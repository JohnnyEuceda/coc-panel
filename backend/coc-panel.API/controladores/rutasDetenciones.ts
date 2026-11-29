import type { FastifyInstance } from 'fastify';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { FinalizarDetencion } from '../../coc-panel.applications/detenciones/FinalizarDetencion';
import type { ListarUmbrales, ReemplazarUmbrales } from '../../coc-panel.applications/detenciones/GestionarUmbrales';
import type { IniciarDetencion } from '../../coc-panel.applications/detenciones/IniciarDetencion';
import { esquemaMotivo, esquemaReglaUmbrales } from '../../coc-panel.applications/detenciones/dtos';

export interface CasosDeUsoDetenciones {
  iniciar: IniciarDetencion;
  finalizar: FinalizarDetencion;
  listarUmbrales: ListarUmbrales;
  reemplazarUmbrales: ReemplazarUmbrales;
}

export function registrarRutasDetenciones(app: FastifyInstance, casos: CasosDeUsoDetenciones): void {
  app.post('/viajes/:id/detenciones', async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    const motivo = esquemaMotivo.parse(request.body ?? undefined);
    const detencion = await casos.iniciar.ejecutar(id, motivo);
    return reply.status(201).send(detencion);
  });

  app.post('/detenciones/:id/finalizar', async (request) => {
    const { id } = esquemaParametroId.parse(request.params);
    const motivo = esquemaMotivo.parse(request.body ?? undefined);
    return casos.finalizar.ejecutar(id, motivo);
  });

  app.get('/umbrales-detencion', async () => casos.listarUmbrales.ejecutar());

  app.put('/umbrales-detencion', async (request) => {
    const { procesoId, umbrales } = esquemaReglaUmbrales.parse(request.body);
    return casos.reemplazarUmbrales.ejecutar(procesoId, umbrales);
  });
}
