import { z } from 'zod';
import { NoEncontrado } from '../../shared/dominio/errores';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { conContexto } from '../../shared/infraestructura/db/contexto';
import { esquemaParametroId } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';

const esquemaCentro = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  pais: z.string().trim().min(1, 'El país es obligatorio').max(60),
  activo: z.boolean().default(true),
});

/**
 * Vertical slice "centros": los centros de monitoreo (clientes del SaaS).
 * Exclusivo del usuario global. Un centro nuevo nace con los umbrales de
 * detención por defecto (5 y 10 minutos); sus catálogos empiezan vacíos.
 */
export function crearModuloCentros(db: BaseDeDatos): ModuloHttp {
  return {
    nombre: 'centros',
    registrar(app) {
      app.get('/centros', async () =>
        db.consultar(
          `SELECT c.id, c.nombre, c.pais, c.activo,
                  (SELECT count(*)::int FROM usuario u WHERE u.centro_id = c.id AND NOT u.es_global) AS usuarios
           FROM centro_operacion c ORDER BY c.nombre`,
        ),
      );

      app.post('/centros', async (request, reply) => {
        const datos = esquemaCentro.parse(request.body);
        // Contexto de sistema solo para sembrar los umbrales del centro nuevo.
        const id = await conContexto({ sistema: true }, () =>
          db.transaccion(async (tx) => {
            const [fila] = await tx.consultar<{ id: number }>(
              'INSERT INTO centro_operacion (nombre, pais, activo) VALUES ($1, $2, $3) RETURNING id',
              [datos.nombre, datos.pais, datos.activo],
            );
            await tx.consultar(
              `INSERT INTO umbral_detencion (centro_id, proceso_id, minutos, mensaje) VALUES
                 ($1, NULL, 5, 'Llamar al motorista'),
                 ($1, NULL, 10, 'Llamar al coordinador de seguridad de la zona')`,
              [fila!.id],
            );
            return fila!.id;
          }),
        );
        return reply.status(201).send({ id });
      });

      app.put('/centros/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const datos = esquemaCentro.parse(request.body);
        const filas = await db.consultar(
          'UPDATE centro_operacion SET nombre = $2, pais = $3, activo = $4 WHERE id = $1 RETURNING id',
          [id, datos.nombre, datos.pais, datos.activo],
        );
        if (filas.length === 0) throw new NoEncontrado(`No existe el centro ${id}.`);
        if (!datos.activo) {
          // Centro desactivado: sus usuarios pierden la sesión al instante.
          await db.consultar(
            'DELETE FROM sesion s USING usuario u WHERE u.id = s.usuario_id AND u.centro_id = $1 AND NOT u.es_global',
            [id],
          );
        }
        return reply.status(204).send();
      });
    },
  };
}
