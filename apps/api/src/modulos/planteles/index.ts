import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId, idPositivo } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarPlantel,
  CrearPlantel,
  EliminarPlantel,
  ListarPlanteles,
} from './aplicacion/CasosDeUsoPlanteles';
import { ROLES_PLANTEL } from './dominio/Plantel';
import { RepositorioPlantelesPg } from './infraestructura/RepositorioPlantelesPg';

const esquemaPlantel = z.object({
  nombre: z.string(),
  activo: z.boolean().default(true),
  roles: z.array(z.object({ procesoId: idPositivo, rol: z.enum(ROLES_PLANTEL) })).max(500),
});

/** Vertical slice "planteles": orígenes y destinos por proceso. */
export function crearModuloPlanteles(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioPlantelesPg(db);
  const listar = new ListarPlanteles(repositorio);
  const crear = new CrearPlantel(repositorio);
  const actualizar = new ActualizarPlantel(repositorio);
  const eliminar = new EliminarPlantel(repositorio);

  return {
    nombre: 'planteles',
    registrar(app) {
      app.get('/planteles', async () => listar.ejecutar());
      app.post('/planteles', async (request, reply) =>
        reply.status(201).send(await crear.ejecutar(esquemaPlantel.parse(request.body))),
      );
      app.put('/planteles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await actualizar.ejecutar(id, esquemaPlantel.parse(request.body));
        return reply.status(204).send();
      });
      app.delete('/planteles/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
