import { textoRequerido } from '../../../shared/dominio/validacion';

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

export interface RepositorioGrupos {
  listar(): Promise<Grupo[]>;
  obtener(id: number): Promise<Grupo | null>;
  crear(nombre: string, procesoIds: readonly number[]): Promise<number>;
  renombrar(id: number, nombre: string): Promise<boolean>;
  asignarProcesos(id: number, procesoIds: readonly number[]): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}
