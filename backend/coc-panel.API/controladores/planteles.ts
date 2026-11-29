import { CasosCatalogoSimple } from '../../coc-panel.applications/catalogoSimple/CatalogoSimple';
import { RepositorioCatalogoSimplePg } from '../../coc-panel.infrastructure/catalogoSimple/RepositorioCatalogoSimplePg';
import { registrarRutasCatalogoSimple } from '../comun/CatalogoSimple';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ActualizarPlantel, CrearPlantel, EliminarPlantel, ListarPlanteles } from '../../coc-panel.applications/planteles/CasosDeUsoPlanteles';
import { RepositorioPlantelesPg } from '../../coc-panel.infrastructure/planteles/RepositorioPlantelesPg';
import { esquemaPlantel } from '../../coc-panel.applications/planteles/dtos';

/** Controlador "planteles": orígenes y destinos por proceso, y sus tipos. */
export function crearModuloPlanteles(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioPlantelesPg(db);
  const listar = new ListarPlanteles(repositorio);
  const crear = new CrearPlantel(repositorio);
  const actualizar = new ActualizarPlantel(repositorio);
  const eliminar = new EliminarPlantel(repositorio);
  const tipos = new CasosCatalogoSimple(
    new RepositorioCatalogoSimplePg(db, {
      tabla: 'tipo_ubicacion',
      tablaUso: 'ubicacion',
      columnaUso: 'tipo_ubicacion_id',
    }),
    'El tipo de plantel',
  );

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
      registrarRutasCatalogoSimple(app, '/tipos-plantel', tipos);
    },
  };
}
