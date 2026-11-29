import { z } from 'zod';

export const esquemaMotivo = z
  .object({ motivo: z.string().max(500).optional().nullable() })
  .optional()
  .transform((cuerpo) => cuerpo?.motivo ?? null);

export const esquemaReglaUmbrales = z.object({
  procesoId: z.number().int().positive().nullable(),
  umbrales: z.array(z.object({ minutos: z.number().int(), mensaje: z.string().max(200) })),
});

