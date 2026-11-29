import { z } from 'zod';
import { fechaOpcional, idPositivo, idsEnTexto } from '../comun/esquemas';
import { ESTADOS_VIAJE } from '../../coc-panel.domain/viajes/Viaje';

export const esquemaFiltro = z.object({
  procesoIds: idsEnTexto,
  estado: z.enum(ESTADOS_VIAJE).default('EN_RUTA'),
});

export const idOpcional = z.coerce.number().int().positive().optional().or(z.literal('').transform(() => undefined));

export const esquemaHistorial = z.object({
  procesoIds: idsEnTexto,
  motoristaId: idOpcional,
  empresaId: idOpcional,
  unidad: z.string().trim().max(30).optional(),
  salidaDesde: fechaOpcional,
  salidaHasta: fechaOpcional,
  llegadaDesde: fechaOpcional,
  llegadaHasta: fechaOpcional,
  detenciones: z.enum(['todas', 'con', 'sin']).default('todas'),
  operadorId: idOpcional,
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(200).default(50),
});

export const esquemaViaje = z.object({
  procesoId: idPositivo,
  motoristaId: idPositivo,
  unidadId: idPositivo,
  origenId: idPositivo,
  destinoId: idPositivo,
  salidaEn: z.coerce.date().optional(),
  observaciones: z.string().max(500).optional().nullable(),
});

export const esquemaEdicion = esquemaViaje.extend({
  salidaEn: z.coerce.date(),
  llegadaEn: z.coerce.date().nullable().default(null),
  observacionFinal: z.string().max(500).nullable().default(null),
});

