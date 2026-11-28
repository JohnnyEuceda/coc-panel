import { z } from 'zod';

/** Id numérico positivo recibido en la ruta (:id). */
export const esquemaParametroId = z.object({
  id: z.coerce.number().int().positive(),
});
