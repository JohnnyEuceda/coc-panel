import { z } from 'zod';
import { idPositivo } from '../comun/esquemas';

export const textoNulo = z.string().nullable().default(null);

export const esquemaUnidad = z.object({
  placa: z.string(),
  registro: textoNulo,
  tipoUnidadId: idPositivo,
  empresaId: idPositivo,
  procesoId: idPositivo,
  activo: z.boolean().default(true),
  gps: z
    .object({ plataforma: textoNulo, usuario: textoNulo, contrasena: textoNulo })
    .default({ plataforma: null, usuario: null, contrasena: null }),
});

