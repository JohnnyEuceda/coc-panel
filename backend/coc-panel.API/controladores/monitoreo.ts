import { ConsultarMonitoresDeViaje, RegistrarLatido } from '../../coc-panel.applications/monitoreo/CasosDeUsoMonitoreo';
import { esquemaLatido } from '../../coc-panel.applications/monitoreo/dtos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import { RepositorioMonitoreoPg } from '../../coc-panel.infrastructure/monitoreo/RepositorioMonitoreoPg';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';

/** Controlador de monitoreo: latido de la pantalla y "monitoreado por" de un viaje. */
export function crearModuloMonitoreo(db: BaseDeDatos): ModuloHttp {
  const repo = new RepositorioMonitoreoPg(db);
  const latido = new RegistrarLatido(repo);
  const monitores = new ConsultarMonitoresDeViaje(repo);

  return {
    nombre: 'monitoreo',
    registrar(app) {
      app.post('/monitoreo/latido', async (request, reply) => {
        await latido.ejecutar(esquemaLatido.parse(request.body).procesoIds);
        return reply.status(204).send();
      });

      app.get('/monitoreo/viajes/:id', async (request) => monitores.ejecutar(esquemaParametroId.parse(request.params).id));
    },
  };
}
