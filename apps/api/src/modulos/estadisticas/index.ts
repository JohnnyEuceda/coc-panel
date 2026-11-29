import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';

export const PERIODOS = ['hoy', 'semana', 'mes', 'anio'] as const;
export type Periodo = (typeof PERIODOS)[number];

export interface ElementoTop {
  id: number;
  nombre: string;
  valor: number;
  /** Dato secundario (minutos detenido, duración promedio, etc.). */
  extra: number | null;
}

/**
 * Vertical slice "estadisticas" (reemplaza al antiguo "resumen").
 * Todo se calcula sobre viajes del periodo elegido (por hora de salida, en
 * la zona horaria del centro). "mio=true" limita a los viajes que el usuario
 * tuvo en su pantalla de Monitoreo mientras estaban en ruta.
 * Los tops usan viajes FINALIZADOS: son historia, no operación en vivo.
 */
export function crearModuloEstadisticas(db: BaseDeDatos, zonaHoraria: string): ModuloHttp {
  const consultas = (periodo: Periodo, mio: boolean) => {
    const filtroMio = mio
      ? `AND EXISTS (SELECT 1 FROM monitoreo_operador m
                     WHERE m.usuario_id = coc_usuario() AND m.proceso_id = v.proceso_id
                       AND m.desde <= COALESCE(v.llegada_en, now()) AND m.hasta >= v.salida_en)`
      : '';
    const unidad = { hoy: 'day', semana: 'week', mes: 'month', anio: 'year' }[periodo];
    // CTE común: viajes del periodo (sin cancelados) + minutos detenido de cada uno.
    const base = `
      WITH desde AS (SELECT date_trunc('${unidad}', now() AT TIME ZONE $1) AT TIME ZONE $1 AS t),
      v AS (
        SELECT v.*,
               EXTRACT(EPOCH FROM (v.llegada_en - v.salida_en)) / 60 AS duracion_min,
               (SELECT count(*) FROM detencion d WHERE d.viaje_id = v.id)::int AS n_det,
               COALESCE((SELECT sum(EXTRACT(EPOCH FROM (COALESCE(d.fin_en, now()) - d.inicio_en)) / 60)
                         FROM detencion d WHERE d.viaje_id = v.id), 0) AS min_det
        FROM viaje v, desde
        WHERE v.estado_viaje_id <> 3 AND v.salida_en >= desde.t ${filtroMio}
      ),
      f AS (SELECT * FROM v WHERE estado_viaje_id = 2)`;
    const top = (sql: string) => db.consultar<ElementoTop>(`${base} ${sql}`, [zonaHoraria]);

    return {
      conteos: db.consultar<Record<Periodo, number>>(
        `WITH lim AS (
           SELECT date_trunc('day',   now() AT TIME ZONE $1) AT TIME ZONE $1 AS hoy,
                  date_trunc('week',  now() AT TIME ZONE $1) AT TIME ZONE $1 AS semana,
                  date_trunc('month', now() AT TIME ZONE $1) AT TIME ZONE $1 AS mes,
                  date_trunc('year',  now() AT TIME ZONE $1) AT TIME ZONE $1 AS anio)
         SELECT count(*) FILTER (WHERE v.salida_en >= lim.hoy)::int    AS hoy,
                count(*) FILTER (WHERE v.salida_en >= lim.semana)::int AS semana,
                count(*) FILTER (WHERE v.salida_en >= lim.mes)::int    AS mes,
                count(*)::int                                          AS anio
         FROM viaje v, lim
         WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.anio ${filtroMio}`,
        [zonaHoraria],
      ),
      resumen: db.consultar<{
        finalizados: number;
        duracionPromedioMin: number | null;
        conDetencion: number;
        detenciones: number;
        minutosDetenido: number;
      }>(
        `${base}
         SELECT count(*)::int AS finalizados,
                round(avg(duracion_min))::int AS "duracionPromedioMin",
                count(*) FILTER (WHERE n_det > 0)::int AS "conDetencion",
                COALESCE(sum(n_det), 0)::int AS detenciones,
                round(COALESCE(sum(min_det), 0))::int AS "minutosDetenido"
         FROM f`,
        [zonaHoraria],
      ),
      porProceso: db.consultar<{ id: number; nombre: string; color: string; valor: number }>(
        `${base}
         SELECT p.id, p.nombre, p.color, count(v.id)::int AS valor
         FROM proceso p LEFT JOIN v ON v.proceso_id = p.id
         WHERE p.activo
         GROUP BY p.id, p.nombre, p.color, p.orden
         ORDER BY p.orden, p.nombre`,
        [zonaHoraria],
      ),
      porHora: db.consultar<{ hora: number; valor: number }>(
        `${base}
         SELECT EXTRACT(HOUR FROM salida_en AT TIME ZONE $1)::int AS hora, count(*)::int AS valor
         FROM v GROUP BY 1 ORDER BY 1`,
        [zonaHoraria],
      ),
      motoristasViajes: top(`
         SELECT mo.id, mo.nombre_completo AS nombre, count(*)::int AS valor,
                round(avg(f.duracion_min))::int AS extra
         FROM f JOIN motorista mo ON mo.id = f.motorista_id
         GROUP BY mo.id, mo.nombre_completo ORDER BY valor DESC, nombre LIMIT 5`),
      motoristasDetenciones: top(`
         SELECT mo.id, mo.nombre_completo AS nombre, sum(f.n_det)::int AS valor,
                round(sum(f.min_det))::int AS extra
         FROM f JOIN motorista mo ON mo.id = f.motorista_id
         WHERE f.n_det > 0
         GROUP BY mo.id, mo.nombre_completo ORDER BY valor DESC, extra DESC LIMIT 5`),
      unidadesDetenciones: top(`
         SELECT u.id, u.placa AS nombre, sum(f.n_det)::int AS valor, round(sum(f.min_det))::int AS extra
         FROM f JOIN unidad u ON u.id = f.unidad_id
         WHERE f.n_det > 0
         GROUP BY u.id, u.placa ORDER BY valor DESC, extra DESC LIMIT 5`),
      empresasDetenido: top(`
         SELECT e.id, e.nombre, round(sum(f.min_det))::int AS valor, sum(f.n_det)::int AS extra
         FROM f JOIN motorista mo ON mo.id = f.motorista_id JOIN empresa e ON e.id = mo.empresa_id
         WHERE f.n_det > 0
         GROUP BY e.id, e.nombre ORDER BY valor DESC LIMIT 5`),
      rutas: top(`
         SELECT min(f.id)::int AS id, o.nombre || ' → ' || d.nombre AS nombre, count(*)::int AS valor,
                round(avg(f.duracion_min))::int AS extra
         FROM f JOIN ubicacion o ON o.id = f.origen_id JOIN ubicacion d ON d.id = f.destino_id
         GROUP BY o.id, o.nombre, d.id, d.nombre ORDER BY valor DESC, nombre LIMIT 5`),
    };
  };

  return {
    nombre: 'estadisticas',
    registrar(app) {
      app.get('/estadisticas', async (request) => {
        const { periodo, mio } = z
          .object({
            periodo: z.enum(PERIODOS).default('mes'),
            mio: z.enum(['true', 'false']).default('false'),
          })
          .parse(request.query);
        const q = consultas(periodo, mio === 'true');
        const [conteos, resumen, porProceso, porHora, mv, md, ud, ed, rutas] = await Promise.all([
          q.conteos,
          q.resumen,
          q.porProceso,
          q.porHora,
          q.motoristasViajes,
          q.motoristasDetenciones,
          q.unidadesDetenciones,
          q.empresasDetenido,
          q.rutas,
        ]);
        const horas = Array.from({ length: 24 }, (_, h) => porHora.find((x) => x.hora === h)?.valor ?? 0);
        return {
          periodo,
          conteos: conteos[0],
          resumen: resumen[0],
          porProceso,
          porHora: horas,
          tops: {
            motoristasViajes: mv,
            motoristasDetenciones: md,
            unidadesDetenciones: ud,
            empresasDetenido: ed,
            rutas,
          },
        };
      });
    },
  };
}
