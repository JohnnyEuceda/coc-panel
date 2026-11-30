import type { Empresa, DatosEmpresa, DependientesDesactivados, ProcesoEnUso } from '../../coc-panel.domain/empresas/Empresa';

export interface RepositorioEmpresas {
  listar(): Promise<Empresa[]>;
  crear(datos: DatosEmpresa): Promise<number>;
  /** null si la empresa no existe. */
  estaActiva(id: number): Promise<boolean | null>;
  /**
   * Guarda la empresa y, si se pide, deja inactivos a TODOS sus motoristas y
   * unidades en la misma transacción. null si la empresa no existe.
   */
  actualizar(id: number, datos: DatosEmpresa, desactivarDependientes: boolean): Promise<DependientesDesactivados | null>;
  eliminar(id: number): Promise<boolean>;
  procesosEnUso(id: number): Promise<ProcesoEnUso[]>;
}
