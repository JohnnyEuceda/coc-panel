import { textoRequerido } from '../comun/validacion';

/** Pestaña creada por el monitor que agrupa procesos (p. ej. "Grupo 1", "Mis procesos"). */
export interface Grupo {
  readonly id: number;
  readonly nombre: string;
  readonly orden: number;
  readonly procesoIds: number[];
}

export function normalizarNombreGrupo(nombre: string): string {
  return textoRequerido(nombre, 'El nombre del grupo', 60);
}

