import { z } from 'zod';

/** Id numérico positivo recibido en la ruta (:id). */
export const esquemaParametroId = z.object({
  id: z.coerce.number().int().positive(),
});

export const idPositivo = z.number().int().positive();

/** Lista de ids en el cuerpo JSON. */
export const listaIds = z.array(idPositivo).max(500);

/** "1,2,3" en query string → [1, 2, 3] */
export const idsEnTexto = z
  .string()
  .default('')
  .transform((texto) =>
    texto
      .split(',')
      .map((p) => Number.parseInt(p.trim(), 10))
      .filter((n) => Number.isInteger(n) && n > 0),
  );

/** Fecha "AAAA-MM-DD" opcional en query string. */
export const fechaOpcional = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD')
  .optional()
  .or(z.literal('').transform(() => undefined));

/** DTO para activar / desactivar un registro: { activo }. */
export const esquemaActivo = z.object({ activo: z.boolean() });
