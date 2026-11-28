import { DatosInvalidos } from '../../../shared/dominio/errores';

export const ESTADOS_VIAJE = ['EN_RUTA', 'FINALIZADO', 'CANCELADO'] as const;
export type EstadoViaje = (typeof ESTADOS_VIAJE)[number];

/** Datos para registrar un viaje. */
export interface NuevoViaje {
  readonly procesoId: number;
  readonly motoristaId: number;
  readonly unidadId: number;
  readonly origenId: number;
  readonly destinoId: number;
  readonly salidaEn: Date;
  readonly observaciones: string | null;
}

/** Tolerancia para registrar una salida "en el futuro" por diferencias de reloj. */
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;

/** Reglas de negocio de un viaje nuevo. Lanza DatosInvalidos si no se cumplen. */
export function validarNuevoViaje(viaje: NuevoViaje, ahora: Date): void {
  if (viaje.origenId === viaje.destinoId) {
    throw new DatosInvalidos('El origen y el destino deben ser distintos.');
  }
  if (Number.isNaN(viaje.salidaEn.getTime())) {
    throw new DatosInvalidos('La hora de salida no es válida.');
  }
  if (viaje.salidaEn.getTime() - ahora.getTime() > TOLERANCIA_FUTURO_MS) {
    throw new DatosInvalidos('La hora de salida no puede estar en el futuro.');
  }
}

/** Solo un viaje en ruta puede finalizarse. */
export function validarPuedeFinalizar(estado: EstadoViaje): void {
  if (estado !== 'EN_RUTA') {
    throw new DatosInvalidos(`El viaje ya está ${estado.toLowerCase()}.`);
  }
}

/**
 * Modelo de lectura para el panel: el viaje con sus datos relacionados
 * ya resueltos, listo para mostrar.
 */
export interface ViajeDetalle {
  readonly id: number;
  readonly estado: EstadoViaje;
  readonly salidaEn: string;
  readonly llegadaEn: string | null;
  readonly observaciones: string | null;
  readonly proceso: { id: number; codigo: string; nombre: string; color: string };
  readonly motorista: { id: number; nombre: string; telefono: string | null };
  readonly unidad: { id: number; placa: string; tipo: string };
  readonly proveedor: { id: number; nombre: string };
  readonly origen: { id: number; nombre: string };
  readonly destino: { id: number; nombre: string };
  readonly detencionActiva: { id: number; inicioEn: string; motivo: string | null } | null;
}

export interface FiltroViajes {
  readonly procesoIds: readonly number[];
  readonly estado: EstadoViaje;
}
