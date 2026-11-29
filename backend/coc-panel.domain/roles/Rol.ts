import { DatosInvalidos } from '../comun/errores';
import { textoOpcional, textoRequerido } from '../comun/validacion';
import { esPermiso, PERMISOS } from '../acceso/Permisos';

/** Rol: combinación libre de permisos (los crea el usuario global). */
export interface Rol {
  readonly id: number;
  readonly nombre: string;
  readonly descripcion: string | null;
  readonly permisos: string[];
  /** Cuántos usuarios lo tienen asignado. */
  readonly usuarios: number;
}

export interface DatosRol {
  readonly nombre: string;
  readonly descripcion: string | null;
  readonly permisos: readonly string[];
}

/** Permiso del catálogo (tabla "permiso"). */
export interface PermisoCatalogo {
  readonly clave: string;
  readonly grupo: string;
  readonly descripcion: string;
}

/** Reglas: nombre obligatorio, permisos conocidos, sin repetir y al menos uno. */
export function normalizarRol(d: DatosRol): DatosRol {
  const permisos = [...new Set(d.permisos)];
  const invalido = permisos.find((p) => !esPermiso(p));
  if (invalido) throw new DatosInvalidos(`Permiso desconocido: ${invalido}`);
  if (permisos.length === 0) throw new DatosInvalidos('Marca al menos un permiso.');
  if (permisos.length > PERMISOS.length) throw new DatosInvalidos('Demasiados permisos.');
  return {
    nombre: textoRequerido(d.nombre, 'El nombre del rol', 60),
    descripcion: textoOpcional(d.descripcion, 'La descripción', 200),
    permisos,
  };
}
