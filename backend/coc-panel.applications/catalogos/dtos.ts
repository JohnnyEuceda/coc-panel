import { z } from 'zod';

export const idOpcional = z.coerce.number().int().positive().optional();

export const esquemaConsulta = z.object({
  procesoId: z.coerce.number().int().positive(),
  motoristaId: idOpcional,
  unidadId: idOpcional,
  origenId: idOpcional,
  destinoId: idOpcional,
});

