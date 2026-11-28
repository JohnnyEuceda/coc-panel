import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { esquemaParametroId } from '../../../shared/http/esquemas';
import type { FinalizarDetencion } from '../aplicacion/FinalizarDetencion';
import type { ListarUmbrales, ReemplazarUmbrales } from '../aplicacion/GestionarUmbrales';
import type { IniciarDetencion } from '../aplicacion/IniciarDetencion';

const esquemaMotivo = z
  .object({ motivo: z.string().max(500).optional().nullable() })
  .optional()
  .transform((cuerpo) => cuerpo?.motivo ?? null);

const esquemaReglaUmbrales = z.object({
  procesoId: z.number().int().positive().nullable(),
  umbrales: z.array(z.object({ minutos: z.number().int(), mensaje: z.string().max(200) })),
});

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
