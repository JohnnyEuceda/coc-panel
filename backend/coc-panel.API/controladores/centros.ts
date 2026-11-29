import { GestionarCentros } from '../../coc-panel.applications/centros/CasosDeUsoCentros';
import { esquemaCentro } from '../../coc-panel.applications/centros/dtos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import { RepositorioCentrosPg } from '../../coc-panel.infrastructure/centros/RepositorioCentrosPg';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';

/** Controlador de centros de monitoreo (solo usuario global, ver politicas.ts). */
export function crearModuloCentros(db: BaseDeDatos): ModuloHttp {
  const casos = new GestionarCentros(new RepositorioCentrosPg(db));

  return {
    nombre: 'centros',
    registrar(app) {
      app.get('/centros', async () => casos.listar());

      app.post('/centros', async (request, reply) =>
        reply.status(201).send(await casos.crear(esquemaCentro.parse(request.body))),
      );

      app.put('/centros/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await casos.actualizar(id, esquemaCentro.parse(request.body));
        return reply.status(204).send();
      });
    },
  };
}
