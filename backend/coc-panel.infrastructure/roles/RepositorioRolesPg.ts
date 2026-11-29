import type { RepositorioRoles } from '../../coc-panel.applications/roles/contratos';
import type { DatosRol, PermisoCatalogo, Rol } from '../../coc-panel.domain/roles/Rol';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';

export class RepositorioRolesPg implements RepositorioRoles {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Rol[]> {
    return this.db.consultar<Rol>(
      `SELECT r.id, r.nombre, r.descripcion,
              COALESCE((SELECT array_agg(rp.permiso ORDER BY p.orden) FROM rol_permiso rp
                        JOIN permiso p ON p.clave = rp.permiso WHERE rp.rol_id = r.id), '{}') AS permisos,
              (SELECT count(*)::int FROM usuario u WHERE u.rol_id = r.id) AS usuarios
       FROM rol r ORDER BY r.nombre`,
    );
  }

  catalogoPermisos(): Promise<PermisoCatalogo[]> {
    return this.db.consultar<PermisoCatalogo>('SELECT clave, grupo, descripcion FROM permiso ORDER BY orden');
  }

  crear(d: DatosRol): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>('INSERT INTO rol (nombre, descripcion) VALUES ($1, $2) RETURNING id', [
        d.nombre,
        d.descripcion,
      ]);
      await tx.consultar('INSERT INTO rol_permiso (rol_id, permiso) SELECT $1, unnest($2::text[])', [fila!.id, d.permisos]);
      return fila!.id;
    });
  }

  actualizar(id: number, d: DatosRol): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const filas = await tx.consultar('UPDATE rol SET nombre = $2, descripcion = $3 WHERE id = $1 RETURNING id', [
        id,
        d.nombre,
        d.descripcion,
      ]);
      if (filas.length === 0) return false;
      await tx.consultar('DELETE FROM rol_permiso WHERE rol_id = $1', [id]);
      await tx.consultar('INSERT INTO rol_permiso (rol_id, permiso) SELECT $1, unnest($2::text[])', [id, d.permisos]);
      return true;
    });
  }

  async usuariosConRol(id: number): Promise<number> {
    const [fila] = await this.db.consultar<{ n: number }>('SELECT count(*)::int AS n FROM usuario WHERE rol_id = $1', [id]);
    return fila?.n ?? 0;
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM rol WHERE id = $1 RETURNING id', [id])).length > 0;
  }
}
