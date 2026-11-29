import { z } from 'zod';

/** DTO de entrada para crear o editar un rol. */
export const esquemaRol = z.object({
  nombre: z.string().max(60),
  descripcion: z.string().max(200).nullable().default(null),
  permisos: z.array(z.string()).max(50),
});
