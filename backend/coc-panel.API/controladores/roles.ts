import { GestionarRoles } from '../../coc-panel.applications/roles/CasosDeUsoRoles';
import { esquemaRol } from '../../coc-panel.applications/roles/dtos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { RepositorioRolesPg } from '../../coc-panel.infrastructure/roles/RepositorioRolesPg';
import { actorDe } from '../comun/actor';
import type { ModuloHttp } from '../comun/ModuloHttp';

/** Controlador de roles. Crear/editar/borrar: solo el usuario global (ver politicas.ts). */
export function crearModuloRoles(db: BaseDeDatos): ModuloHttp {
  const casos = new GestionarRoles(new RepositorioRolesPg(db));

  return {
    nombre: 'roles',
    registrar(app) {
      app.get('/permisos', async () => casos.permisos());

      app.get('/roles', async (request) => casos.listar(actorDe(request)));

      app.post('/roles', async (request, reply) => reply.status(201).send(await casos.crear(esquemaRol.parse(request.body))));

      app.put('/roles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await casos.actualizar(id, esquemaRol.parse(request.body));
        return reply.status(204).send();
      });

      app.delete('/roles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await casos.eliminar(id);
        return reply.status(204).send();
      });
    },
  };
}
