import { DatosInvalidos } from '../../../shared/dominio/errores';
import { textoRequerido } from '../../../shared/dominio/validacion';

/** Proceso: entidad global que engloba viajes (Granel, Pollo Vivo, ...). */
export interface Proceso {
  readonly id: number;
  readonly codigo: string | null;
  readonly nombre: string;
  readonly color: string;
  readonly activo: boolean;
  readonly orden: number;
}

/** Lo que el usuario puede personalizar de un proceso. */
export interface DatosProceso {
  readonly nombre: string;
  readonly color: string;
  readonly activo: boolean;
}

const PATRON_COLOR = /^#[0-9a-f]{6}$/i;

/** Valida y normaliza (nombre recortado, color en minúsculas). */
export function normalizarProceso(datos: DatosProceso): DatosProceso {
  const nombre = textoRequerido(datos.nombre, 'El nombre del proceso', 100);
  const color = datos.color.trim().toLowerCase();
  if (!PATRON_COLOR.test(color)) {
    throw new DatosInvalidos('El color debe tener formato hexadecimal #rrggbb.');
  }
  return { nombre, color, activo: datos.activo };
}
