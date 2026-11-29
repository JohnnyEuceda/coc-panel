import { z } from 'zod';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId, listaIds } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { AsignarProcesosAGrupo, CrearGrupo, EliminarGrupo, ListarGrupos, RenombrarGrupo } from '../../coc-panel.applications/grupos/CasosDeUsoGrupos';
import { RepositorioGruposPg } from '../../coc-panel.infrastructure/grupos/RepositorioGruposPg';

/** Controlador "grupos": pestañas personalizadas de procesos. */
export function crearModuloGrupos(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioGruposPg(db);
  const listar = new ListarGrupos(repositorio);
  const crear = new CrearGrupo(repositorio);
  const renombrar = new RenombrarGrupo(repositorio);
  const asignar = new AsignarProcesosAGrupo(repositorio);
  const eliminar = new EliminarGrupo(repositorio);

  return {
    nombre: 'grupos',
    registrar(app) {
      app.get('/grupos', async () => listar.ejecutar());

      app.post('/grupos', async (request, reply) => {
        const { nombre, procesoIds } = z
          .object({ nombre: z.string(), procesoIds: listaIds.default([]) })
          .parse(request.body);
        return reply.status(201).send(await crear.ejecutar(nombre, procesoIds));
      });

      app.put('/grupos/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const { nombre } = z.object({ nombre: z.string() }).parse(request.body);
        await renombrar.ejecutar(id, nombre);
        return reply.status(204).send();
      });

      app.put('/grupos/:id/procesos', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const { procesoIds } = z.object({ procesoIds: listaIds }).parse(request.body);
        await asignar.ejecutar(id, procesoIds);
        return reply.status(204).send();
      });

      app.delete('/grupos/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
