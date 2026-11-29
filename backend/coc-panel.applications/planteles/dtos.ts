import { z } from 'zod';
import { idPositivo } from '../comun/esquemas';
import { ROLES_PLANTEL } from '../../coc-panel.domain/planteles/Plantel';

export const coordenada = z.number().finite().nullable().default(null);

export const esquemaPlantel = z.object({
  nombre: z.string(),
  tipoPlantelId: idPositivo,
  latitud: coordenada,
  longitud: coordenada,
  enlaceMapa: z.string().nullable().default(null),
  comentarios: z.string().nullable().default(null),
  activo: z.boolean().default(true),
  roles: z.array(z.object({ procesoId: idPositivo, rol: z.enum(ROLES_PLANTEL) })).max(500),
});

