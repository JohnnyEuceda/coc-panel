import { z } from 'zod';
import { listaIds } from '../comun/esquemas';

export const esquemaEmpresa = z.object({
  nombre: z.string(),
  comentarios: z.string().nullable().default(null),
  activo: z.boolean().default(true),
  procesoIds: listaIds,
});

