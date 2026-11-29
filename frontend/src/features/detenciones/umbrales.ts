import type { Umbral, UmbralConfigurado } from './tipos';

/**
 * Umbrales que aplican a un proceso: los propios si existen; si no, los globales.
 * (Misma regla que el dominio de la API.)
 */
export function resolverUmbrales(todos: readonly UmbralConfigurado[], procesoId: number): Umbral[] {
  const propios = todos.filter((u) => u.procesoId === procesoId);
  const elegidos = propios.length > 0 ? propios : todos.filter((u) => u.procesoId === null);
  return elegidos.map(({ minutos, mensaje }) => ({ minutos, mensaje })).sort((a, b) => a.minutos - b.minutos);
}

export type NivelDetencion = 'normal' | 'aviso' | 'critico';

export interface EstadoCronometro {
  segundos: number;
  alcanzados: Umbral[];
  siguiente: Umbral | null;
  nivel: NivelDetencion;
}

/** Calcula el estado del cronómetro de una detención en un instante dado. */
export function estadoCronometro(inicioEnMs: number, ahoraMs: number, umbrales: readonly Umbral[]): EstadoCronometro {
  const segundos = Math.max(0, Math.floor((ahoraMs - inicioEnMs) / 1000));
  const minutos = segundos / 60;
  const alcanzados = umbrales.filter((u) => u.minutos <= minutos);
  const siguiente = umbrales.find((u) => u.minutos > minutos) ?? null;
  const nivel: NivelDetencion =
    alcanzados.length === 0 ? 'normal' : alcanzados.length >= umbrales.length ? 'critico' : 'aviso';
  return { segundos, alcanzados, siguiente, nivel };
}
