import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarProceso,
  CrearProceso,
  EliminarProceso,
  ListarProcesos,
} from './aplicacion/CasosDeUsoProcesos';
import { RepositorioProcesosPg } from './infraestructura/RepositorioProcesosPg';

const esquemaProceso = z.object({
  nombre: z.string(),
  color: z.string(),
  activo: z.boolean().default(true),
});

/** Vertical slice "procesos": ver y personalizar procesos (nombre, color, activo). */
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
