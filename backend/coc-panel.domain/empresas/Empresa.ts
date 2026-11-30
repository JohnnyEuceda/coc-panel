import { DatosInvalidos } from '../comun/errores';
import { idsUnicos, textoOpcional, textoRequerido } from '../comun/validacion';

/** Empresa de transporte (tercerizada o flota propia) y los procesos a los que da transporte. */
export interface Empresa {
  readonly id: number;
  readonly nombre: string;
  readonly comentarios: string | null;
  readonly activo: boolean;
  readonly procesoIds: number[];
  /** Cuántos motoristas y unidades le pertenecen (total y activos). */
  readonly motoristas: number;
  readonly motoristasActivos: number;
  readonly unidades: number;
  readonly unidadesActivas: number;
}

/** Resultado de guardar una empresa: cuántos dependientes quedaron inactivos. */
export interface DependientesDesactivados {
  readonly motoristas: number;
  readonly unidades: number;
}

export interface DatosEmpresa {
  readonly nombre: string;
  readonly comentarios: string | null;
  readonly activo: boolean;
  readonly procesoIds: readonly number[];
}

/** Proceso que la empresa usa hoy en alguna unidad o motorista. */
export interface ProcesoEnUso {
  readonly procesoId: number;
  readonly nombre: string;
}

export function normalizarEmpresa(datos: DatosEmpresa): DatosEmpresa {
  const procesoIds = idsUnicos(datos.procesoIds);
  if (procesoIds.length === 0) {
    throw new DatosInvalidos('La empresa debe dar transporte al menos a un proceso.');
  }
  return {
    nombre: textoRequerido(datos.nombre, 'El nombre de la empresa', 120),
    comentarios: textoOpcional(datos.comentarios, 'Los comentarios', 1000),
    activo: datos.activo,
    procesoIds,
  };
}

/**
 * No se puede quitar a la empresa un proceso que todavía usan sus unidades o
 * motoristas: quedarían fuera de las reglas.
 */
export function validarProcesosEnUso(procesoIds: readonly number[], enUso: readonly ProcesoEnUso[]): void {
  const faltan = enUso.filter((p) => !procesoIds.includes(p.procesoId));
  if (faltan.length > 0) {
    throw new DatosInvalidos(
      `No puedes quitar ${faltan.map((p) => `"${p.nombre}"`).join(', ')}: hay unidades o motoristas de esta empresa en ese proceso.`,
    );
  }
}

