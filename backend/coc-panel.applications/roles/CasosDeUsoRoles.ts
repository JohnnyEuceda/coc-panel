import { Conflicto, NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { puedeAsignarRol, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import { normalizarRol, type DatosRol, type PermisoCatalogo, type Rol } from '../../coc-panel.domain/roles/Rol';
import type { RepositorioRoles } from './contratos';

/**
 * Roles: crear/editar/borrar es exclusivo del usuario global (lo exige la API).
 * Al listar se indica si el usuario que consulta puede asignar cada rol.
 */
export class GestionarRoles {
  constructor(private readonly repo: RepositorioRoles) {}

  async listar(actor: UsuarioSesion): Promise<(Rol & { asignable: boolean })[]> {
    return (await this.repo.listar()).map((r) => ({ ...r, asignable: puedeAsignarRol(actor, r.permisos) }));
  }

  permisos(): Promise<PermisoCatalogo[]> {
    return this.repo.catalogoPermisos();
  }

  async crear(datos: DatosRol): Promise<{ id: number }> {
    return { id: await this.repo.crear(normalizarRol(datos)) };
  }

  async actualizar(id: number, datos: DatosRol): Promise<void> {
    if (!(await this.repo.actualizar(id, normalizarRol(datos)))) throw new NoEncontrado(`No existe el rol ${id}.`);
  }

  async eliminar(id: number): Promise<void> {
    if ((await this.repo.usuariosConRol(id)) > 0) {
      throw new Conflicto('Hay usuarios con este rol: asígnales otro antes de borrarlo.');
    }
    if (!(await this.repo.eliminar(id))) throw new NoEncontrado(`No existe el rol ${id}.`);
  }
}
