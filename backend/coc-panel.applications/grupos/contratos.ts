import type { Grupo } from '../../coc-panel.domain/grupos/Grupo';

export interface RepositorioGrupos {
  listar(): Promise<Grupo[]>;
  obtener(id: number): Promise<Grupo | null>;
  crear(nombre: string, procesoIds: readonly number[]): Promise<number>;
  renombrar(id: number, nombre: string): Promise<boolean>;
  asignarProcesos(id: number, procesoIds: readonly number[]): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}
