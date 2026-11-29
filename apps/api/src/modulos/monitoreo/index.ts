import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId, listaIds } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';

/** Si pasan más de 3 minutos sin latido, el siguiente abre un tramo nuevo. */
export const TOLERANCIA_LATIDO_MIN = 3;

/**
 * Vertical slice "monitoreo": quién monitoreó qué y cuándo.
 * La pantalla "Monitoreo" envía un latido cada minuto con los procesos de la
 * pestaña abierta (p. ej. "A1"). Cada latido alarga el tramo
 * (usuario, proceso, desde, hasta). Un viaje fue "monitoreado por" quienes
 * tengan un tramo de su proceso que se cruce con [salida, llegada].
 * Dos operadores pueden cruzarse (cambio de turno): ambos quedan registrados.
 */
export function crearModuloMonitoreo(db: BaseDeDatos): ModuloHttp {
  return {
    nombre: 'monitoreo',
    registrar(app) {
      app.post('/monitoreo/latido', async (request, reply) => {
        const { procesoIds } = z.object({ procesoIds: listaIds }).parse(request.body);
        if (procesoIds.length > 0) {
          await db.consultar(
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
            [procesoIds, TOLERANCIA_LATIDO_MIN],
          );
        }
        return reply.status(204).send();
      });

      app.get('/monitoreo/viajes/:id', async (request) => {
        const { id } = esquemaParametroId.parse(request.params);
        return db.consultar(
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
          [id],
        );
      });
    },
  };
}
