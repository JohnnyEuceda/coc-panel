import type { DetencionActiva } from '../detenciones/tipos';

export type EstadoViaje = 'EN_RUTA' | 'FINALIZADO' | 'CANCELADO';

export interface Viaje {
  id: number;
  estado: EstadoViaje;
  salidaEn: string;
  llegadaEn: string | null;
  observaciones: string | null;
  proceso: { id: number; codigo: string; nombre: string; color: string };
  motorista: { id: number; nombre: string; telefono: string | null };
  unidad: { id: number; placa: string; tipo: string };
  proveedor: { id: number; nombre: string };
  origen: { id: number; nombre: string };
  destino: { id: number; nombre: string };
  detencionActiva: DetencionActiva | null;
}

export interface RespuestaViajes {
  servidorAhora: string;
  viajes: Viaje[];
}

export interface NuevoViaje {
  procesoId: number;
  motoristaId: number;
  unidadId: number;
  origenId: number;
  destinoId: number;
  salidaEn: string;
  observaciones: string | null;
}

export interface Catalogos {
  motoristas: { id: number; nombre: string; proveedor: string }[];
  unidades: { id: number; placa: string; tipo: string; proveedor: string }[];
  ubicaciones: { id: number; nombre: string; tipo: string }[];
}
