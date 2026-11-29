import { DatosInvalidos } from '../../../shared/dominio/errores';
import { textoOpcional } from '../../../shared/dominio/validacion';

export interface Unidad {
  readonly id: number;
  readonly placa: string;
  /** Número de registro interno ("Reg"), opcional. */
  readonly registro: string | null;
  readonly tipo: { id: number; nombre: string };
  readonly empresa: { id: number; nombre: string };
  readonly proceso: { id: number; nombre: string; color: string };
  readonly activo: boolean;
}

/** Acceso a la plataforma GPS de la unidad (opcional). */
export interface AccesoGps {
  readonly plataforma: string | null;
  readonly usuario: string | null;
  /** En el dominio viaja en claro; la infraestructura la guarda cifrada. */
  readonly contrasena: string | null;
}

export interface DatosUnidad {
  readonly placa: string;
  readonly registro: string | null;
  readonly tipoUnidadId: number;
  readonly empresaId: number;
  readonly procesoId: number;
  readonly activo: boolean;
  readonly gps: AccesoGps;
}

/** Campos vacíos → null. La contraseña no se recorta (puede llevar espacios). */
export function normalizarAccesoGps(gps: AccesoGps): AccesoGps {
  const contrasena = gps.contrasena && gps.contrasena.length > 0 ? gps.contrasena : null;
  if (contrasena && contrasena.length > 200) throw new DatosInvalidos('La contraseña admite como máximo 200 caracteres.');
  return {
    plataforma: textoOpcional(gps.plataforma, 'La plataforma', 80),
    usuario: textoOpcional(gps.usuario, 'El usuario', 120),
    contrasena,
  };
}

const PATRON_PLACA = /^[A-Z0-9][A-Z0-9 -]{0,18}[A-Z0-9]$/;

/** Placa en mayúsculas y sin espacios repetidos. */
export function normalizarUnidad(d: DatosUnidad): DatosUnidad {
  const placa = d.placa.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!PATRON_PLACA.test(placa)) {
    throw new DatosInvalidos('La placa debe tener entre 2 y 20 caracteres (letras, números, guiones).');
  }
  return {
    ...d,
    placa,
    registro: textoOpcional(d.registro, 'El registro interno', 30)?.toUpperCase() ?? null,
    gps: normalizarAccesoGps(d.gps),
  };
}

/** La unidad solo puede estar en un proceso que su empresa atiende. */
export function validarProcesoDeEmpresa(procesoId: number, procesosEmpresa: readonly number[] | null): void {
  if (procesosEmpresa === null) throw new DatosInvalidos('La empresa seleccionada no existe.');
  if (!procesosEmpresa.includes(procesoId)) {
    throw new DatosInvalidos('La empresa no da transporte a ese proceso. Agrégalo primero a la empresa.');
  }
}

export interface RepositorioUnidades {
  listar(): Promise<Unidad[]>;
  /** Acceso GPS (con la contraseña descifrada); null si la unidad no existe. */
  obtenerAccesoGps(id: number): Promise<AccesoGps | null>;
  crear(datos: DatosUnidad): Promise<number>;
  actualizar(id: number, datos: DatosUnidad): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}

/** Puerto propio para no depender del slice de empresas. */
export interface ConsultaEmpresasUnidad {
  procesosDe(empresaId: number): Promise<number[] | null>;
}
