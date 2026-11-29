import type { DatosRol, PermisoCatalogo, Rol } from '../../coc-panel.domain/roles/Rol';

/** Contrato: lo implementa coc-panel.infrastructure. */
export interface RepositorioRoles {
  listar(): Promise<Rol[]>;
  catalogoPermisos(): Promise<PermisoCatalogo[]>;
  crear(datos: DatosRol): Promise<number>;
  /** false si el rol no existe. */
  actualizar(id: number, datos: DatosRol): Promise<boolean>;
  usuariosConRol(id: number): Promise<number>;
  /** false si el rol no existe. */
  eliminar(id: number): Promise<boolean>;
}
