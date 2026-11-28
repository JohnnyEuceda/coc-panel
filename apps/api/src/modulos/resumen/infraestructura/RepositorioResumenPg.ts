import type { BaseDeDatos } from '../../../shared/infraestructura/db/BaseDeDatos';
import type { RepositorioResumen, ResumenProceso } from '../dominio/Resumen';

/**
 * Conteo por proceso. "hoy / semana (desde el lunes) / mes / año" cuentan
 * viajes por hora de SALIDA en la zona horaria del COC, sin los cancelados.
 */
export class RepositorioResumenPg implements RepositorioResumen {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly zonaHoraria: string,
  ) {}

  porProceso(): Promise<ResumenProceso[]> {
    return this.db.consultar<ResumenProceso>(
      `WITH lim AS (
         SELECT date_trunc('day',   now() AT TIME ZONE $1) AT TIME ZONE $1 AS hoy,
                date_trunc('week',  now() AT TIME ZONE $1) AT TIME ZONE $1 AS semana,
                date_trunc('month', now() AT TIME ZONE $1) AT TIME ZONE $1 AS mes,
                date_trunc('year',  now() AT TIME ZONE $1) AT TIME ZONE $1 AS anio
       )
       SELECT p.id, p.nombre, p.color,
              count(v.id) FILTER (WHERE v.estado_viaje_id = 1)::int                                AS "enRuta",
              count(v.id) FILTER (WHERE v.estado_viaje_id = 1 AND d.id IS NOT NULL)::int           AS detenidos,
              count(v.id) FILTER (WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.hoy)::int    AS hoy,
              count(v.id) FILTER (WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.semana)::int AS semana,
              count(v.id) FILTER (WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.mes)::int    AS mes,
              count(v.id) FILTER (WHERE v.estado_viaje_id <> 3 AND v.salida_en >= lim.anio)::int   AS anio
       FROM proceso p
       CROSS JOIN lim
       LEFT JOIN viaje v     ON v.proceso_id = p.id AND (v.estado_viaje_id = 1 OR v.salida_en >= lim.anio)
       LEFT JOIN detencion d ON d.viaje_id = v.id AND d.fin_en IS NULL
       WHERE p.activo
       GROUP BY p.id, p.nombre, p.color, p.orden
       ORDER BY p.orden, p.nombre`,
      [this.zonaHoraria],
    );
  }
}
