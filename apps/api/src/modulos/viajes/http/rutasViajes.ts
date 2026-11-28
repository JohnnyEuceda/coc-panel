import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { esquemaParametroId } from '../../../shared/http/esquemas';
import type { Reloj } from '../../../shared/dominio/Reloj';
import { ESTADOS_VIAJE } from '../dominio/Viaje';
import type { FinalizarViaje } from '../aplicacion/FinalizarViaje';
import type { ListarViajes } from '../aplicacion/ListarViajes';
import type { RegistrarViaje } from '../aplicacion/RegistrarViaje';

const esquemaFiltro = z.object({
  // "1,2,3" → [1, 2, 3]
  procesoIds: z
    .string()
    .default('')
    .transform((texto) =>
      texto
        .split(',')
        .map((p) => Number.parseInt(p.trim(), 10))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  estado: z.enum(ESTADOS_VIAJE).default('EN_RUTA'),
});

const id = z.number().int().positive();
const esquemaNuevoViaje = z.object({
  procesoId: id,
  motoristaId: id,
  unidadId: id,
  origenId: id,
  destinoId: id,
  salidaEn: z.coerce.date().optional(),
  observaciones: z.string().trim().max(500).optional().nullable(),
});

export interface CasosDeUsoViajes {
  listar: ListarViajes;
  registrar: RegistrarViaje;
  finalizar: FinalizarViaje;
}

export function registrarRutasViajes(app: FastifyInstance, casos: CasosDeUsoViajes, reloj: Reloj): void {
  app.get('/viajes', async (request) => {
    const filtro = esquemaFiltro.parse(request.query);
    const viajes = await casos.listar.ejecutar(filtro);
    // servidorAhora permite al cliente corregir diferencias de reloj en el cronómetro.
    return { servidorAhora: reloj.ahora().toISOString(), viajes };
  });

  app.post('/viajes', async (request, reply) => {
    const datos = esquemaNuevoViaje.parse(request.body);
    const creado = await casos.registrar.ejecutar({
      ...datos,
      salidaEn: datos.salidaEn ?? reloj.ahora(),
      observaciones: datos.observaciones || null,
    });
    return reply.status(201).send(creado);
  });

  app.post('/viajes/:id/finalizar', async (request, reply) => {
    const { id: viajeId } = esquemaParametroId.parse(request.params);
    await casos.finalizar.ejecutar(viajeId);
    return reply.status(204).send();
  });
}
