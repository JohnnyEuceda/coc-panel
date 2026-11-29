import { z } from 'zod';

export const esquemaLogin = z.object({
  correo: z.string().trim().min(3).max(160),
  contrasena: z.string().min(1).max(128),
});

export const esquemaCambio = z.object({
  actual: z.string().min(1).max(128),
  nueva: z.string().min(1).max(128),
});

