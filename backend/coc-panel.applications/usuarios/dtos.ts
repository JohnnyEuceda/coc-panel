import { z } from 'zod';

export const textoOpcional = (max: number) => z.string().max(max).nullable().default(null);

export const esquemaUsuario = z.object({
  nombre1: z.string().max(40),
  nombre2: textoOpcional(40),
  apellido1: z.string().max(40),
  apellido2: textoOpcional(40),
  correo: z.string().max(160),
  telefono: textoOpcional(30),
  rolId: z.number().int().positive(),
  activo: z.boolean().default(true),
});

