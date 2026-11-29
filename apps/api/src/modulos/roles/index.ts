import { z } from 'zod';
import { Conflicto, DatosInvalidos, NoEncontrado } from '../../shared/dominio/errores';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { esPermiso, puedeAsignarRol, PERMISOS } from '../acceso/dominio/Permisos';
import { actorDe } from '../usuarios';

export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  permisos: string[];
  usuarios: number;
  /** Si el usuario que consulta puede asignar este rol (anti-escalamiento). */
  asignable?: boolean;
}

const esquemaRol = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(60),
  descripcion: z.string().trim().max(200).nullable().default(null),
  permisos: z.array(z.string()).max(PERMISOS.length),
});

/**
 * Vertical slice "roles": cada rol es una combinación libre de permisos.
 * Crear/editar/borrar roles es exclusivo del usuario global; los gerentes
 * solo los ven para asignarlos (si tienen todos sus permisos).
 */
export function crearModuloRoles(db: BaseDeDatos): ModuloHttp {
  const listar = () =>
    db.consultar<Rol>(
      `SELECT r.id, r.nombre, r.descripcion,
              COALESCE((SELECT array_agg(rp.permiso ORDER BY p.orden) FROM rol_permiso rp
                        JOIN permiso p ON p.clave = rp.permiso WHERE rp.rol_id = r.id), '{}') AS permisos,
              (SELECT count(*)::int FROM usuario u WHERE u.rol_id = r.id) AS usuarios
       FROM rol r ORDER BY r.nombre`,
    );

  const guardar = async (id: number | null, datos: z.infer<typeof esquemaRol>): Promise<number> => {
    const permisos = [...new Set(datos.permisos)];
    const invalido = permisos.find((p) => !esPermiso(p));
    if (invalido) throw new DatosInvalidos(`Permiso desconocido: ${invalido}`);
    if (permisos.length === 0) throw new DatosInvalidos('Marca al menos un permiso.');
    return db.transaccion(async (tx) => {
      let rolId = id;
      if (rolId === null) {
        const [fila] = await tx.consultar<{ id: number }>(
          'INSERT INTO rol (nombre, descripcion) VALUES ($1, $2) RETURNING id',
          [datos.nombre, datos.descripcion || null],
        );
        rolId = fila!.id;
      } else {
        const filas = await tx.consultar('UPDATE rol SET nombre = $2, descripcion = $3 WHERE id = $1 RETURNING id', [
          rolId,
          datos.nombre,
          datos.descripcion || null,
        ]);
        if (filas.length === 0) throw new NoEncontrado(`No existe el rol ${rolId}.`);
        await tx.consultar('DELETE FROM rol_permiso WHERE rol_id = $1', [rolId]);
      }
      await tx.consultar('INSERT INTO rol_permiso (rol_id, permiso) SELECT $1, unnest($2::text[])', [rolId, permisos]);
      return rolId;
    });
  };

  return {
    nombre: 'roles',
    registrar(app) {
      app.get('/permisos', async () =>
        db.consultar('SELECT clave, grupo, descripcion FROM permiso ORDER BY orden'),
      );

      app.get('/roles', async (request) => {
        const actor = actorDe(request);
        return (await listar()).map((r) => ({ ...r, asignable: puedeAsignarRol(actor, r.permisos) }));
      });

      app.post('/roles', async (request, reply) => {
        const id = await guardar(null, esquemaRol.parse(request.body));
        return reply.status(201).send({ id });
      });

      app.put('/roles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await guardar(id, esquemaRol.parse(request.body));
        return reply.status(204).send();
      });

      app.delete('/roles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const [uso] = await db.consultar<{ n: number }>('SELECT count(*)::int AS n FROM usuario WHERE rol_id = $1', [id]);
        if ((uso?.n ?? 0) > 0) throw new Conflicto('Hay usuarios con este rol: asígnales otro antes de borrarlo.');
        const filas = await db.consultar('DELETE FROM rol WHERE id = $1 RETURNING id', [id]);
        if (filas.length === 0) throw new NoEncontrado(`No existe el rol ${id}.`);
        return reply.status(204).send();
      });
    },
  };
}
