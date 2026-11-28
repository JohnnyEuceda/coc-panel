import { DatosInvalidos } from '../../../shared/dominio/errores';
import { textoRequerido } from '../../../shared/dominio/validacion';

export const ROLES_PLANTEL = ['ORIGEN', 'DESTINO'] as const;
export type RolPlantel = (typeof ROLES_PLANTEL)[number];

/** En qué procesos participa el plantel y como qué (origen y/o destino). */
export interface RolEnProceso {
  readonly procesoId: number;
  readonly rol: RolPlantel;
}

/** Plantel (ubicación): planta, granja, distribuidora, bodega, cliente... */
export interface Plantel {
  readonly id: number;
  readonly nombre: string;
  readonly activo: boolean;
  readonly roles: RolEnProceso[];
}

export interface DatosPlantel {
  readonly nombre: string;
  readonly activo: boolean;
  readonly roles: readonly RolEnProceso[];
}

/**
 * Un plantel puede ser origen en un proceso y destino en otro (o ambos en el
 * mismo). Debe participar en al menos un proceso. Se eliminan duplicados.
 */
export function normalizarPlantel(d: DatosPlantel): DatosPlantel {
  const vistos = new Map<string, RolEnProceso>();
  for (const r of d.roles) vistos.set(`${r.procesoId}:${r.rol}`, { procesoId: r.procesoId, rol: r.rol });
  const roles = [...vistos.values()].sort((a, b) => a.procesoId - b.procesoId || a.rol.localeCompare(b.rol));
  if (roles.length === 0) {
    throw new DatosInvalidos('El plantel debe ser origen o destino de al menos un proceso.');
  }
  return { nombre: textoRequerido(d.nombre, 'El nombre del plantel', 120), activo: d.activo, roles };
}

export interface RepositorioPlanteles {
  listar(): Promise<Plantel[]>;
  crear(datos: DatosPlantel): Promise<number>;
  actualizar(id: number, datos: DatosPlantel): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}
