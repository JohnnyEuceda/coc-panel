import type { DetencionActiva } from '../detenciones/tipos';

export type EstadoViaje = 'EN_RUTA' | 'FINALIZADO' | 'CANCELADO';

export interface Viaje {
  id: number;
  estado: EstadoViaje;
  salidaEn: string;
  llegadaEn: string | null;
  observaciones: string | null;
  observacionFinal: string | null;
  proceso: { id: number; nombre: string; color: string };
  motorista: { id: number; nombre: string; telefono: string | null };
  unidad: { id: number; placa: string; registro: string | null; tipo: string };
  empresa: { id: number; nombre: string };
  origen: { id: number; nombre: string };
  destino: { id: number; nombre: string };
  detencionActiva: DetencionActiva | null;
  detenciones: { cantidad: number; minutos: number };
  /** Cantidad de comentarios históricos. */
  comentarios: number;
}

export interface ComentarioViaje {
  id: number;
  texto: string;
  creadoEn: string;
}

export interface RespuestaViajes {
  servidorAhora: string;
  viajes: Viaje[];
}

/** Viaje tal como se edita en el formulario. */
export interface ViajeEditable {
  id: number;
  estado: EstadoViaje;
  procesoId: number;
  motoristaId: number;
  unidadId: number;
  origenId: number;
  destinoId: number;
  salidaEn: string;
  llegadaEn: string | null;
  observaciones: string | null;
  observacionFinal: string | null;
}

export interface DatosViaje {
  procesoId: number;
  motoristaId: number;
  unidadId: number;
  origenId: number;
  destinoId: number;
  salidaEn: string;
  llegadaEn?: string | null;
  observaciones: string | null;
  observacionFinal?: string | null;
}

export interface OpcionUnidad {
  id: number;
  placa: string;
  registro: string | null;
  tipo: string;
  empresaId: number;
  empresa: string;
}

export interface OpcionesViaje {
  motoristas: { id: number; nombre: string; telefono: string; empresaId: number; empresa: string }[];
  unidades: OpcionUnidad[];
  origenes: { id: number; nombre: string }[];
  destinos: { id: number; nombre: string }[];
}

export interface FiltroHistorial {
  procesoId: string;
  motoristaId: string;
  empresaId: string;
  unidad: string;
  /** Viajes que salieron desde esta fecha (inclusive). */
  salidaDesde: string;
  /** Viajes que llegaron hasta esta fecha (inclusive). */
  llegadaHasta: string;
  detenciones: 'todas' | 'con' | 'sin';
  /** Usuario que tuvo el viaje en su pantalla de Monitoreo. */
  operadorId: string;
}

export interface PaginaHistorial {
  total: number;
  pagina: number;
  limite: number;
  viajes: Viaje[];
}
