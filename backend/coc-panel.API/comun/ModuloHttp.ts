import type { FastifyInstance } from 'fastify';

/**
 * Contrato que cumple cada vertical slice para exponerse por HTTP.
 * Agregar una funcionalidad = crear un módulo nuevo y sumarlo a la lista en
 * main.ts, sin tocar los demás (Open/Closed).
 */
export interface ModuloHttp {
  readonly nombre: string;
  registrar(app: FastifyInstance): void | Promise<void>;
}
