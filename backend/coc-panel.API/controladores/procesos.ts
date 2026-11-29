import { z } from 'zod';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ActualizarProceso, CrearProceso, EliminarProceso, ListarProcesos } from '../../coc-panel.applications/procesos/CasosDeUsoProcesos';
import { RepositorioProcesosPg } from '../../coc-panel.infrastructure/procesos/RepositorioProcesosPg';
import { esquemaProceso } from '../../coc-panel.applications/procesos/dtos';

/** Controlador "procesos": ver y personalizar procesos (nombre, color, activo). */
export function crearModuloProcesos(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioProcesosPg(db);
  const listar = new ListarProcesos(repositorio);
  const crear = new CrearProceso(repositorio);
  const actualizar = new ActualizarProceso(repositorio);
  const eliminar = new EliminarProceso(repositorio);

  return {
    nombre: 'procesos',
    registrar(app) {
      app.get('/procesos', async (request) => {
        const { incluirInactivos } = z
          .object({ incluirInactivos: z.enum(['true', 'false']).default('false') })
          .parse(request.query);
        return listar.ejecutar(incluirInactivos === 'true');
      });

      app.post('/procesos', async (request, reply) =>
        reply.status(201).send(await crear.ejecutar(esquemaProceso.parse(request.body))),
      );

      app.put('/procesos/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await actualizar.ejecutar(id, esquemaProceso.parse(request.body));
        return reply.status(204).send();
      });

      app.delete('/procesos/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
