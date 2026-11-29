import type { RepositorioMonitoreo } from '../../coc-panel.applications/monitoreo/contratos';
import type { MonitorDeViaje } from '../../coc-panel.domain/monitoreo/Monitoreo';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';

/** coc_usuario() sale del contexto de la petición; RLS limita los procesos al centro. */
export class RepositorioMonitoreoPg implements RepositorioMonitoreo {
  constructor(private readonly db: BaseDeDatos) {}

  async registrarLatido(procesoIds: readonly number[], toleranciaMin: number): Promise<void> {
    await this.db.consultar(
      `WITH p AS (
         SELECT id FROM proceso WHERE id = ANY($1::int[]) AND activo
       ), extendidos AS (
         UPDATE monitoreo_operador m SET hasta = now()
           FROM p
          WHERE m.usuario_id = coc_usuario() AND m.proceso_id = p.id
            AND m.hasta >= now() - make_interval(mins => $2)
         RETURNING m.proceso_id
       )
       INSERT INTO monitoreo_operador (usuario_id, proceso_id, desde, hasta)
       SELECT coc_usuario(), p.id, now(), now() FROM p
       WHERE p.id NOT IN (SELECT proceso_id FROM extendidos)`,
      [procesoIds, toleranciaMin],
    );
  }

  monitoresDeViaje(viajeId: number): Promise<MonitorDeViaje[]> {
    return this.db.consultar<MonitorDeViaje>(
      `SELECT u.id, u.numero, u.nombre_completo AS "nombreCompleto",
              min(greatest(m.desde, v.salida_en)) AS desde,
              max(least(m.hasta, COALESCE(v.llegada_en, now()))) AS hasta
       FROM viaje v
       JOIN monitoreo_operador m ON m.proceso_id = v.proceso_id
                                AND m.desde <= COALESCE(v.llegada_en, now())
                                AND m.hasta >= v.salida_en
       JOIN usuario u ON u.id = m.usuario_id
       WHERE v.id = $1
       GROUP BY u.id, u.numero, u.nombre_completo
       ORDER BY desde`,
      [viajeId],
    );
  }
}
