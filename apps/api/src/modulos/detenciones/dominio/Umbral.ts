import { DatosInvalidos } from '../../../shared/dominio/errores';

/** Aviso que se dispara al llegar a X minutos detenido. */
export interface Umbral {
  readonly minutos: number;
  readonly mensaje: string;
}

/** Umbral guardado. procesoId null = regla global. */
export interface UmbralConfigurado extends Umbral {
  readonly id: number;
  readonly procesoId: number | null;
}

export const MAX_UMBRALES = 10;
export const MAX_MINUTOS = 1440;

/**
 * Umbrales que aplican a un proceso: si el proceso tiene los suyos, reemplazan
 * a los globales; si no, se usan los globales.
 */
export function resolverUmbrales(todos: readonly UmbralConfigurado[], procesoId: number): Umbral[] {
  const propios = todos.filter((u) => u.procesoId === procesoId);
  const elegidos = propios.length > 0 ? propios : todos.filter((u) => u.procesoId === null);
  return elegidos
    .map(({ minutos, mensaje }) => ({ minutos, mensaje }))
    .sort((a, b) => a.minutos - b.minutos);
}

/** Valida un conjunto de umbrales antes de guardarlo. */
export function validarUmbrales(umbrales: readonly Umbral[], esGlobal: boolean): Umbral[] {
  if (esGlobal && umbrales.length === 0) {
    throw new DatosInvalidos('La regla global debe tener al menos un umbral.');
  }
  if (umbrales.length > MAX_UMBRALES) {
    throw new DatosInvalidos(`Máximo ${MAX_UMBRALES} umbrales por regla.`);
  }
  const vistos = new Set<number>();
  const limpios = umbrales.map((u) => {
    if (!Number.isInteger(u.minutos) || u.minutos <= 0 || u.minutos > MAX_MINUTOS) {
      throw new DatosInvalidos(`Los minutos deben ser un entero entre 1 y ${MAX_MINUTOS}.`);
    }
    if (vistos.has(u.minutos)) {
      throw new DatosInvalidos(`El umbral de ${u.minutos} minutos está repetido.`);
    }
    vistos.add(u.minutos);
    const mensaje = u.mensaje.trim();
    if (!mensaje) throw new DatosInvalidos('Cada umbral necesita un mensaje.');
    return { minutos: u.minutos, mensaje };
  });
  return limpios.sort((a, b) => a.minutos - b.minutos);
}
