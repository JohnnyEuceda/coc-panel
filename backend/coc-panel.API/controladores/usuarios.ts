import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import type { HasherContrasenas } from '../../coc-panel.applications/acceso/contratos';
import { actorDe } from '../comun/actor';
import { GestionarUsuarios } from '../../coc-panel.applications/usuarios/CasosDeUsoUsuarios';
import { RepositorioUsuariosPg } from '../../coc-panel.infrastructure/usuarios/RepositorioUsuariosPg';
import { esquemaUsuario } from '../../coc-panel.applications/usuarios/dtos';

/** Controlador "usuarios": el equipo de un centro (operadores, gerentes, etc.). */
export function crearModuloUsuarios(db: BaseDeDatos, hasher: HasherContrasenas): ModuloHttp {
  const casos = new GestionarUsuarios(new RepositorioUsuariosPg(db), hasher);

  return {
    nombre: 'usuarios',
    registrar(app) {
      app.get('/usuarios', async (request) => casos.listar(actorDe(request)));

      // Lista corta para filtros "Monitoreado por" (cualquier usuario del centro).
      app.get('/operadores', async (request) => casos.operadores(actorDe(request)));

      app.post('/usuarios', async (request, reply) =>
        reply.status(201).send(await casos.crear(actorDe(request), esquemaUsuario.parse(request.body))),
      );

      app.put('/usuarios/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await casos.actualizar(actorDe(request), id, esquemaUsuario.parse(request.body));
        return reply.status(204).send();
      });

      app.post('/usuarios/:id/restablecer-contrasena', async (request) => {
        const { id } = esquemaParametroId.parse(request.params);
        return casos.restablecerContrasena(actorDe(request), id);
      });
    },
  };
}
