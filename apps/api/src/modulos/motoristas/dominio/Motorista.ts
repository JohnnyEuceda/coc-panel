import { DatosInvalidos } from '../../../shared/dominio/errores';
import { idsUnicos, textoOpcional, textoRequerido } from '../../../shared/dominio/validacion';

/** Bloqueo abierto de la lista negra. */
export interface BloqueoActivo {
  readonly id: number;
  readonly motivo: string;
  readonly bloqueadoEn: string;
}

export interface Motorista {
  readonly id: number;
  readonly nombre1: string;
  readonly nombre2: string | null;
  readonly apellido1: string;
  readonly apellido2: string | null;
  readonly nombreCompleto: string;
  readonly dni: string;
  readonly telefono: string;
  readonly empresa: { id: number; nombre: string };
  readonly procesoIds: number[];
  readonly activo: boolean;
  /** Notas libres del equipo sobre el motorista. */
  readonly comentarios: string | null;
  /** null = no está en lista negra. */
  readonly bloqueo: BloqueoActivo | null;
}

export interface DatosMotorista {
  readonly nombre1: string;
  readonly nombre2: string | null;
  readonly apellido1: string;
  readonly apellido2: string | null;
  readonly dni: string;
  readonly telefono: string;
  readonly empresaId: number;
  readonly procesoIds: readonly number[];
  readonly activo: boolean;
  readonly comentarios: string | null;
}

/** Registro histórico de la lista negra. */
export interface RegistroBloqueo {
  readonly id: number;
  readonly motivo: string;
  readonly bloqueadoEn: string;
  readonly levantadoEn: string | null;
  readonly notaLevantamiento: string | null;
}

const PATRON_DNI = /^[0-9A-Za-z-]{5,20}$/;
const PATRON_TELEFONO = /^[0-9+()\-\s]{7,20}$/;

export function normalizarMotorista(d: DatosMotorista): DatosMotorista {
  const dni = d.dni.trim().toUpperCase();
  if (!PATRON_DNI.test(dni)) {
    throw new DatosInvalidos('El DNI debe tener entre 5 y 20 caracteres (números, letras y guiones).');
  }
  const telefono = d.telefono.trim();
  if (!PATRON_TELEFONO.test(telefono)) {
    throw new DatosInvalidos('El teléfono debe tener entre 7 y 20 caracteres (números, espacios, +, -).');
  }
  const procesoIds = idsUnicos(d.procesoIds);
  if (procesoIds.length === 0) {
    throw new DatosInvalidos('El motorista debe tener al menos un proceso asignado.');
  }
  return {
    nombre1: textoRequerido(d.nombre1, 'El primer nombre', 40),
    nombre2: textoOpcional(d.nombre2, 'El segundo nombre', 40),
    apellido1: textoRequerido(d.apellido1, 'El primer apellido', 40),
    apellido2: textoOpcional(d.apellido2, 'El segundo apellido', 40),
    dni,
    telefono,
    empresaId: d.empresaId,
    procesoIds,
    activo: d.activo,
    comentarios: textoOpcional(d.comentarios, 'Los comentarios', 2000),
  };
}

/**
 * Un motorista solo puede estar autorizado en procesos a los que su empresa
 * da transporte. procesosEmpresa null = la empresa no existe.
 */
export function validarProcesosDeEmpresa(procesoIds: readonly number[], procesosEmpresa: readonly number[] | null): void {
  if (procesosEmpresa === null) throw new DatosInvalidos('La empresa seleccionada no existe.');
  const fuera = procesoIds.filter((id) => !procesosEmpresa.includes(id));
  if (fuera.length > 0) {
    throw new DatosInvalidos('Hay procesos asignados que la empresa no atiende. Agrégalos primero a la empresa.');
  }
}

export function normalizarMotivoBloqueo(motivo: string): string {
  return textoRequerido(motivo, 'El motivo del bloqueo', 500);
}
