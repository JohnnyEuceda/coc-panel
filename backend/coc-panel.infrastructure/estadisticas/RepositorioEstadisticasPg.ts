import type { FiltroEstadisticas, RepositorioEstadisticas } from '../../coc-panel.applications/estadisticas/contratos';
import type { ElementoTop, Periodo, ResumenFinalizados, Tops } from '../../coc-panel.domain/estadisticas/Estadisticas';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';

const UNIDAD_SQL: Record<Periodo, string> = { hoy: 'day', semana: 'week', mes: 'month', anio: 'year' };

/** "Monitoreado por mí": el viaje se cruzó con un tramo de monitoreo del usuario de la petición. */
function filtroMio(mio: boolean): string {
  return mio
    ? `AND EXISTS (SELECT 1 FROM monitoreo_operador m
                   WHERE m.usuario_id = coc_usuario() AND m.proceso_id = v.proceso_id
                     AND m.desde <= COALESCE(v.llegada_en, now()) AND m.hasta >= v.salida_en)`
    : '';
}

/** RLS limita todo al centro de la petición. $1 = zona horaria del centro. */
export class RepositorioEstadisticasPg implements RepositorioEstadisticas {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly zonaHoraria: string,
  ) {}

  /** CTE común: viajes del periodo (sin cancelados) con minutos detenido; f = solo finalizados. */
  private base(f: FiltroEstadisticas): string {
    return `
      WITH desde AS (SELECT date_trunc('${UNIDAD_SQL[f.periodo]}', now() AT TIME ZONE $1) AT TIME ZONE $1 AS t),
      v AS (
        SELECT v.*,
               EXTRACT(EPOCH FROM (v.llegada_en - v.salida_en)) / 60 AS duracion_min,
               (SELECT count(*) FROM detencion d WHERE d.viaje_id = v.id)::int AS n_det,
               COALESCE((SELECT sum(EXTRACT(EPOCH FROM (COALESCE(d.fin_en, now()) - d.inicio_en)) / 60)
                         FROM detencion d WHERE d.viaje_id = v.id), 0) AS min_det
        FROM viaje v, desde
        WHERE v.estado_viaje_id <> 3 AND v.salida_en >= desde.t ${filtroMio(f.mio)}
      ),
      f AS (SELECT * FROM v WHERE estado_viaje_id = 2)`;
  }

  async conteos(mio: boolean): Promise<Record<Periodo, number>> {
    const [fila] = await this.db.consultar<Record<Periodo, number>>(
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
       WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.anio ${filtroMio(mio)}`,
      [this.zonaHoraria],
    );
    return fila!;
  }

  async resumen(f: FiltroEstadisticas): Promise<ResumenFinalizados> {
    const [fila] = await this.db.consultar<ResumenFinalizados>(
      `${this.base(f)}
       SELECT count(*)::int AS finalizados,
              round(avg(duracion_min))::int AS "duracionPromedioMin",
              count(*) FILTER (WHERE n_det > 0)::int AS "conDetencion",
              COALESCE(sum(n_det), 0)::int AS detenciones,
              round(COALESCE(sum(min_det), 0))::int AS "minutosDetenido"
       FROM f`,
      [this.zonaHoraria],
    );
    return fila!;
  }

  porProceso(f: FiltroEstadisticas) {
    return this.db.consultar<{ id: number; nombre: string; color: string; valor: number }>(
      `${this.base(f)}
       SELECT p.id, p.nombre, p.color, count(v.id)::int AS valor
       FROM proceso p LEFT JOIN v ON v.proceso_id = p.id
       WHERE p.activo
       GROUP BY p.id, p.nombre, p.color, p.orden
       ORDER BY p.orden, p.nombre`,
      [this.zonaHoraria],
    );
  }

  porHora(f: FiltroEstadisticas) {
    return this.db.consultar<{ hora: number; valor: number }>(
      `${this.base(f)}
       SELECT EXTRACT(HOUR FROM salida_en AT TIME ZONE $1)::int AS hora, count(*)::int AS valor
       FROM v GROUP BY 1 ORDER BY 1`,
      [this.zonaHoraria],
    );
  }

  async tops(f: FiltroEstadisticas): Promise<Tops> {
    const top = (sql: string) => this.db.consultar<ElementoTop>(`${this.base(f)} ${sql}`, [this.zonaHoraria]);
    const [motoristasViajes, motoristasDetenciones, unidadesDetenciones, empresasDetenido, rutas] = await Promise.all([
      top(`SELECT mo.id, mo.nombre_completo AS nombre, count(*)::int AS valor, round(avg(f.duracion_min))::int AS extra
           FROM f JOIN motorista mo ON mo.id = f.motorista_id
           GROUP BY mo.id, mo.nombre_completo ORDER BY valor DESC, nombre LIMIT 5`),
      top(`SELECT mo.id, mo.nombre_completo AS nombre, sum(f.n_det)::int AS valor, round(sum(f.min_det))::int AS extra
           FROM f JOIN motorista mo ON mo.id = f.motorista_id WHERE f.n_det > 0
           GROUP BY mo.id, mo.nombre_completo ORDER BY valor DESC, extra DESC LIMIT 5`),
      top(`SELECT u.id, u.placa AS nombre, sum(f.n_det)::int AS valor, round(sum(f.min_det))::int AS extra
           FROM f JOIN unidad u ON u.id = f.unidad_id WHERE f.n_det > 0
           GROUP BY u.id, u.placa ORDER BY valor DESC, extra DESC LIMIT 5`),
      top(`SELECT e.id, e.nombre, round(sum(f.min_det))::int AS valor, sum(f.n_det)::int AS extra
           FROM f JOIN motorista mo ON mo.id = f.motorista_id JOIN empresa e ON e.id = mo.empresa_id
           WHERE f.n_det > 0
           GROUP BY e.id, e.nombre ORDER BY valor DESC LIMIT 5`),
      top(`SELECT min(f.id)::int AS id, o.nombre || ' → ' || d.nombre AS nombre, count(*)::int AS valor,
                  round(avg(f.duracion_min))::int AS extra
           FROM f JOIN ubicacion o ON o.id = f.origen_id JOIN ubicacion d ON d.id = f.destino_id
           GROUP BY o.id, o.nombre, d.id, d.nombre ORDER BY valor DESC, nombre LIMIT 5`),
    ]);
    return { motoristasViajes, motoristasDetenciones, unidadesDetenciones, empresasDetenido, rutas };
  }
}
