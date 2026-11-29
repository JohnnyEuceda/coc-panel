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

/** Datos completos al editar un viaje (en ruta o finalizado). */
export interface DatosEdicionViaje extends NuevoViaje {
  readonly llegadaEn: Date | null;
  readonly observacionFinal: string | null;
}

/** Viaje tal como se carga en el formulario de edición. */
export interface ViajeEditable {
  readonly id: number;
  readonly estado: EstadoViaje;
  readonly procesoId: number;
  readonly motoristaId: number;
  readonly unidadId: number;
  readonly origenId: number;
  readonly destinoId: number;
  readonly salidaEn: string;
  readonly llegadaEn: string | null;
  readonly observaciones: string | null;
  readonly observacionFinal: string | null;
}

/** Tolerancia para registrar una hora "en el futuro" por diferencias de reloj. */
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;

function validarFechaNoFutura(fecha: Date, ahora: Date, campo: string): void {
  if (Number.isNaN(fecha.getTime())) throw new DatosInvalidos(`${campo} no es válida.`);
  if (fecha.getTime() - ahora.getTime() > TOLERANCIA_FUTURO_MS) {
    throw new DatosInvalidos(`${campo} no puede estar en el futuro.`);
  }
}

/** Reglas básicas de un viaje nuevo. Lanza DatosInvalidos si no se cumplen. */
export function validarNuevoViaje(viaje: NuevoViaje, ahora: Date): void {
  if (viaje.origenId === viaje.destinoId) {
    throw new DatosInvalidos('El origen y el destino deben ser distintos.');
  }
  validarFechaNoFutura(viaje.salidaEn, ahora, 'La hora de salida');
}

/**
 * Reglas al editar: lo mismo que un viaje nuevo, más la llegada según el estado.
 * Devuelve los datos ajustados (un viaje en ruta no tiene llegada ni comentario final).
 */
export function validarEdicionViaje(datos: DatosEdicionViaje, estado: EstadoViaje, ahora: Date): DatosEdicionViaje {
  validarNuevoViaje(datos, ahora);
  if (estado === 'EN_RUTA') return { ...datos, llegadaEn: null, observacionFinal: null };

  if (!datos.llegadaEn) throw new DatosInvalidos('Un viaje finalizado necesita hora de llegada.');
  validarFechaNoFutura(datos.llegadaEn, ahora, 'La hora de llegada');
  if (datos.llegadaEn.getTime() < datos.salidaEn.getTime()) {
    throw new DatosInvalidos('La llegada no puede ser anterior a la salida.');
  }
  return datos;
}

/** Solo un viaje en ruta puede finalizarse. */
export function validarPuedeFinalizar(estado: EstadoViaje): void {
  if (estado !== 'EN_RUTA') {
    throw new DatosInvalidos(`El viaje ya está ${estado.toLowerCase()}.`);
  }
}

// ---------------------------------------------------------------------------
// Coherencia con los catálogos
// ---------------------------------------------------------------------------

/** Hechos de los catálogos necesarios para validar un viaje. */
export interface HechosViaje {
  readonly motorista: {
    nombre: string;
    empresaId: number;
    procesoIds: number[];
    activo: boolean;
    enListaNegra: boolean;
  } | null;
  readonly unidad: { placa: string; empresaId: number; procesoId: number; activo: boolean } | null;
  readonly origenHabilitado: boolean;
  readonly destinoHabilitado: boolean;
}

/**
 * Reglas del COC:
 *  - el motorista debe estar autorizado en el proceso, activo y fuera de lista negra;
 *  - la unidad debe pertenecer al proceso y estar activa;
 *  - motorista y unidad deben ser de la misma empresa;
 *  - el origen y el destino deben tener ese rol en el proceso.
 * Al editar, un motorista o unidad que NO cambió no se revisa por estado
 * (para poder corregir viajes viejos aunque hoy estén inactivos).
 */
export function validarCoherencia(
  viaje: NuevoViaje,
  hechos: HechosViaje,
  anterior?: { motoristaId: number; unidadId: number },
): void {
  const { motorista, unidad } = hechos;
  if (!motorista) throw new DatosInvalidos('El motorista no existe.');
  if (!unidad) throw new DatosInvalidos('La unidad no existe.');

  if (anterior?.motoristaId !== viaje.motoristaId) {
    if (motorista.enListaNegra) throw new DatosInvalidos(`${motorista.nombre} está en lista negra.`);
    if (!motorista.activo) throw new DatosInvalidos(`${motorista.nombre} está inactivo.`);
  }
  if (anterior?.unidadId !== viaje.unidadId && !unidad.activo) {
    throw new DatosInvalidos(`La unidad ${unidad.placa} está inactiva.`);
  }
  if (!motorista.procesoIds.includes(viaje.procesoId)) {
    throw new DatosInvalidos(`${motorista.nombre} no está autorizado para este proceso.`);
  }
  if (unidad.procesoId !== viaje.procesoId) {
    throw new DatosInvalidos(`La unidad ${unidad.placa} pertenece a otro proceso.`);
  }
  if (unidad.empresaId !== motorista.empresaId) {
    throw new DatosInvalidos(`${motorista.nombre} no puede conducir la unidad ${unidad.placa}: es de otra empresa.`);
  }
  if (!hechos.origenHabilitado) throw new DatosInvalidos('El origen no está habilitado como origen de este proceso.');
  if (!hechos.destinoHabilitado) throw new DatosInvalidos('El destino no está habilitado como destino de este proceso.');
}

// ---------------------------------------------------------------------------
// Modelos de lectura
// ---------------------------------------------------------------------------

/** El viaje con sus datos relacionados ya resueltos, listo para mostrar. */
export interface ViajeDetalle {
  readonly id: number;
  readonly estado: EstadoViaje;
  readonly salidaEn: string;
  readonly llegadaEn: string | null;
  readonly observaciones: string | null;
  readonly observacionFinal: string | null;
  readonly proceso: { id: number; nombre: string; color: string };
  readonly motorista: { id: number; nombre: string; telefono: string | null };
  readonly unidad: { id: number; placa: string; registro: string | null; tipo: string };
  readonly empresa: { id: number; nombre: string };
  readonly origen: { id: number; nombre: string };
  readonly destino: { id: number; nombre: string };
  readonly detencionActiva: { id: number; inicioEn: string; motivo: string | null } | null;
  readonly detenciones: { cantidad: number; minutos: number };
  /** Cantidad de comentarios históricos del viaje. */
  readonly comentarios: number;
}

// ---------------------------------------------------------------------------
// Comentarios históricos del viaje (solo se agregan; quedan como bitácora)
// ---------------------------------------------------------------------------
export interface ComentarioViaje {
  readonly id: number;
  readonly texto: string;
  readonly creadoEn: string;
}

export const MAX_COMENTARIO = 1000;

export interface FiltroViajes {
  readonly procesoIds: readonly number[];
  readonly estado: EstadoViaje;
}

export type FiltroDetenciones = 'todas' | 'con' | 'sin';

/** Filtros del historial. Fechas "AAAA-MM-DD" en la zona horaria del COC, inclusivas. */
export interface FiltroHistorial {
  readonly procesoIds: readonly number[];
  readonly motoristaId?: number;
  readonly empresaId?: number;
  /** Texto contenido en la placa o en el registro interno. */
  readonly unidad?: string;
  readonly salidaDesde?: string;
  readonly salidaHasta?: string;
  readonly llegadaDesde?: string;
  readonly llegadaHasta?: string;
  readonly detenciones: FiltroDetenciones;
  /** Usuario que tuvo el viaje en su pantalla de Monitoreo. */
  readonly operadorId?: number;
  readonly pagina: number;
  readonly limite: number;
}

export interface PaginaHistorial {
  readonly total: number;
  readonly pagina: number;
  readonly limite: number;
  readonly viajes: ViajeDetalle[];
}
