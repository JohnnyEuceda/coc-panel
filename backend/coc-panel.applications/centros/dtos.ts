import { z } from 'zod';

/** DTO de entrada para crear o editar un centro de monitoreo. */
export const esquemaCentro = z.object({
  nombre: z.string().max(120),
  pais: z.string().max(60),
  activo: z.boolean().default(true),
});
