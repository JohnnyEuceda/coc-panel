import { DatosInvalidos } from './errores';

/** Texto obligatorio, recortado y con largo máximo. */
export function textoRequerido(valor: string | null | undefined, campo: string, max: number): string {
  const limpio = (valor ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio) throw new DatosInvalidos(`${campo} es obligatorio.`);
  if (limpio.length > max) throw new DatosInvalidos(`${campo} admite como máximo ${max} caracteres.`);
  return limpio;
}

/** Texto opcional: vacío → null. */
export function textoOpcional(valor: string | null | undefined, campo: string, max: number): string | null {
  const limpio = (valor ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio) return null;
  if (limpio.length > max) throw new DatosInvalidos(`${campo} admite como máximo ${max} caracteres.`);
  return limpio;
}

/** Lista de ids sin repetidos, en orden ascendente. */
export function idsUnicos(ids: readonly number[]): number[] {
  return [...new Set(ids)].sort((a, b) => a - b);
}
