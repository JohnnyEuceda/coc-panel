import { DatosInvalidos } from '../../../shared/dominio/errores';
import { textoOpcional } from '../../../shared/dominio/validacion';

export interface TipoUnidad {
  readonly id: number;
  readonly nombre: string;
}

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

export interface DatosUnidad {
  readonly placa: string;
  readonly registro: string | null;
  readonly tipoUnidadId: number;
  readonly empresaId: number;
  readonly procesoId: number;
  readonly activo: boolean;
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
  listarTipos(): Promise<TipoUnidad[]>;
  crear(datos: DatosUnidad): Promise<number>;
  actualizar(id: number, datos: DatosUnidad): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}

/** Puerto propio para no depender del slice de empresas. */
export interface ConsultaEmpresasUnidad {
  procesosDe(empresaId: number): Promise<number[] | null>;
}
