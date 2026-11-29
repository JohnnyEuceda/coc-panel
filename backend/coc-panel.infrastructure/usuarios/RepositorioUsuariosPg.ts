import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import type { DatosUsuario, Usuario, UsuarioObjetivo } from '../../coc-panel.domain/usuarios/Usuario';
import type { RepositorioUsuarios } from '../../coc-panel.applications/usuarios/contratos';

const COLUMNAS = `
  u.id, u.numero, u.nombre1, u.nombre2, u.apellido1, u.apellido2,
  u.nombre_completo AS "nombreCompleto", u.correo, u.telefono,
  CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('id', r.id, 'nombre', r.nombre) END AS rol,
  u.es_global AS "esGlobal", u.activo, u.debe_cambiar AS "debeCambiarContrasena",
  to_char(u.ultimo_acceso AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "ultimoAcceso"`;

/**
 * La tabla usuario no tiene RLS (el inicio de sesión necesita buscar por
 * correo en todos los centros), así que AQUÍ cada consulta filtra por centro.
 */
export class RepositorioUsuariosPg implements RepositorioUsuarios {
  constructor(private readonly db: BaseDeDatos) {}

  listar(centroId: number): Promise<Usuario[]> {
    return this.db.consultar<Usuario>(
      `SELECT ${COLUMNAS} FROM usuario u LEFT JOIN rol r ON r.id = u.rol_id
       WHERE u.centro_id = $1 AND NOT u.es_global
       ORDER BY u.numero`,
      [centroId],
    );
  }

  async objetivo(id: number): Promise<UsuarioObjetivo | null> {
    const [fila] = await this.db.consultar<UsuarioObjetivo>(
      `SELECT u.id, u.centro_id AS "centroId", u.es_global AS "esGlobal",
              COALESCE((SELECT array_agg(permiso) FROM rol_permiso WHERE rol_id = u.rol_id), '{}') AS "permisosRol"
       FROM usuario u WHERE u.id = $1`,
      [id],
    );
    return fila ?? null;
  }

  async permisosDeRol(rolId: number): Promise<string[] | null> {
    const [fila] = await this.db.consultar<{ permisos: string[] }>(
      `SELECT COALESCE((SELECT array_agg(permiso) FROM rol_permiso WHERE rol_id = r.id), '{}') AS permisos
       FROM rol r WHERE r.id = $1`,
      [rolId],
    );
    return fila?.permisos ?? null;
  }

  crear(centroId: number, d: DatosUsuario, hash: string): Promise<Usuario> {
    return this.db.transaccion(async (tx) => {
      // Candado por centro: dos altas simultáneas no reciben el mismo número.
      await tx.consultar('SELECT pg_advisory_xact_lock(7301, $1)', [centroId]);
      const [{ id } = { id: 0 }] = await tx.consultar<{ id: number }>(
        `INSERT INTO usuario (centro_id, rol_id, numero, nombre1, nombre2, apellido1, apellido2, correo, telefono,
                              hash_contrasena, debe_cambiar, activo)
         VALUES ($1, $2, (SELECT COALESCE(max(numero), 0) + 1 FROM usuario WHERE centro_id = $1),
                 $3, $4, $5, $6, $7, $8, $9, TRUE, $10)
         RETURNING id`,
        [centroId, d.rolId, d.nombre1, d.nombre2, d.apellido1, d.apellido2, d.correo, d.telefono, hash, d.activo],
      );
      const [usuario] = await tx.consultar<Usuario>(
        `SELECT ${COLUMNAS} FROM usuario u LEFT JOIN rol r ON r.id = u.rol_id WHERE u.id = $1`,
        [id],
      );
      return usuario!;
    });
  }

  async actualizar(id: number, d: DatosUsuario): Promise<void> {
    await this.db.consultar(
      `UPDATE usuario SET rol_id = $2, nombre1 = $3, nombre2 = $4, apellido1 = $5, apellido2 = $6,
              correo = $7, telefono = $8, activo = $9
       WHERE id = $1 AND NOT es_global`,
      [id, d.rolId, d.nombre1, d.nombre2, d.apellido1, d.apellido2, d.correo, d.telefono, d.activo],
    );
  }

  async fijarContrasenaTemporal(id: number, hash: string): Promise<void> {
    await this.db.consultar('UPDATE usuario SET hash_contrasena = $2, debe_cambiar = TRUE WHERE id = $1 AND NOT es_global', [
      id,
      hash,
    ]);
  }

  async cerrarSesiones(id: number): Promise<void> {
    await this.db.consultar('DELETE FROM sesion WHERE usuario_id = $1', [id]);
  }

  operadores(centroId: number) {
    // Incluye al usuario global solo si alguna vez monitoreó en este centro.
    return this.db.consultar<{ id: number; numero: number; nombreCompleto: string; activo: boolean }>(
      `SELECT u.id, u.numero, u.nombre_completo AS "nombreCompleto", u.activo
       FROM usuario u
       WHERE u.centro_id = $1 AND NOT u.es_global
          OR u.es_global AND EXISTS (SELECT 1 FROM monitoreo_operador m WHERE m.usuario_id = u.id)
       ORDER BY u.activo DESC, u.nombre_completo`,
      [centroId],
    );
  }
}
