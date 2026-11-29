import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { Conflicto, DatosInvalidos, DemasiadosIntentos, NoAutenticado, NoEncontrado, Prohibido } from '../../coc-panel.domain/comun/errores';

/** Traduce errores de dominio y de validación a respuestas HTTP uniformes. */
export function registrarManejadorErrores(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError | Error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        mensaje: 'Datos inválidos.',
        detalles: error.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
      });
    }
    if (error instanceof NoAutenticado) return reply.status(401).send({ mensaje: error.message });
    if (error instanceof Prohibido) return reply.status(403).send({ mensaje: error.message });
    if (error instanceof DemasiadosIntentos) return reply.status(429).send({ mensaje: error.message });
    if (error instanceof NoEncontrado) return reply.status(404).send({ mensaje: error.message });
    if (error instanceof Conflicto) return reply.status(409).send({ mensaje: error.message });
    if (error instanceof DatosInvalidos) return reply.status(400).send({ mensaje: error.message });

    const estado = (error as FastifyError).statusCode;
    if (estado && estado < 500) {
      return reply.status(estado).send({ mensaje: error.message });
    }

    // Nunca se devuelven detalles internos al cliente.
    request.log.error(error);
    return reply.status(500).send({ mensaje: 'Error interno del servidor.' });
  });
}
