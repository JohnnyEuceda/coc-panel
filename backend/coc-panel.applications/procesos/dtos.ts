import { z } from 'zod';

export const esquemaProceso = z.object({
  nombre: z.string(),
  color: z.string(),
  activo: z.boolean().default(true),
});

