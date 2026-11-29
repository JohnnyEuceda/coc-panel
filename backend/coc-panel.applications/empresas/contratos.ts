import type { Empresa, DatosEmpresa, ProcesoEnUso } from '../../coc-panel.domain/empresas/Empresa';

export interface RepositorioEmpresas {
  listar(): Promise<Empresa[]>;
  crear(datos: DatosEmpresa): Promise<number>;
  actualizar(id: number, datos: DatosEmpresa): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
  procesosEnUso(id: number): Promise<ProcesoEnUso[]>;
}
