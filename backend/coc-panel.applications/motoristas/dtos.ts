import { z } from 'zod';
import { idPositivo, listaIds } from '../comun/esquemas';

export const esquemaMotorista = z.object({
  nombre1: z.string(),
  nombre2: z.string().nullable().default(null),
  apellido1: z.string(),
  apellido2: z.string().nullable().default(null),
  dni: z.string(),
  telefono: z.string(),
  empresaId: idPositivo,
  procesoIds: listaIds,
  activo: z.boolean().default(true),
  comentarios: z.string().max(2000).nullable().default(null),
});

