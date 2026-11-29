import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import { esPermiso, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import type { CredencialUsuario, NuevaSesion, RepositorioAcceso } from '../../coc-panel.applications/acceso/contratos';

interface FilaSesion {
  id: number;
  numero: number;
  nombre_completo: string;
  correo: string;
  es_global: boolean;
  debe_cambiar: boolean;
  centro_id: number;
  rol_id: number | null;
  rol_nombre: string | null;
  permisos: string[];
  centro_activo_id: number;
  centro_activo_nombre: string;
}

/** Tablas de autenticación (sin RLS: se consultan antes de conocer el centro). */
export class RepositorioAccesoPg implements RepositorioAcceso {
  constructor(private readonly db: BaseDeDatos) {}

  async credencialPorCorreo(correo: string): Promise<CredencialUsuario | null> {
    const [fila] = await this.db.consultar<CredencialUsuario>(
      `SELECT u.id, u.correo, u.hash_contrasena AS hash, u.activo,
              (c.activo OR u.es_global) AS "centroActivo"
       FROM usuario u JOIN centro_operacion c ON c.id = u.centro_id
       WHERE lower(u.correo) = lower($1)`,
      [correo],
    );
    return fila ?? null;
  }

  async centroDeUsuario(usuarioId: number): Promise<number> {
    const [fila] = await this.db.consultar<{ centro_id: number }>('SELECT centro_id FROM usuario WHERE id = $1', [usuarioId]);
    return fila!.centro_id;
  }

  async fallosRecientes(correo: string, ip: string, desde: Date) {
    const [fila] = await this.db.consultar<{ por_correo_ip: number; por_correo: number; por_ip: number }>(
      `SELECT count(*) FILTER (WHERE lower(correo) = lower($1) AND ip = $2)::int AS por_correo_ip,
              count(*) FILTER (WHERE lower(correo) = lower($1))::int AS por_correo,
              count(*) FILTER (WHERE ip = $2)::int AS por_ip
       FROM intento_acceso
       WHERE NOT exito AND creado_en > $3 AND (lower(correo) = lower($1) OR ip = $2)`,
      [correo, ip, desde],
    );
    return { porCorreoIp: fila?.por_correo_ip ?? 0, porCorreo: fila?.por_correo ?? 0, porIp: fila?.por_ip ?? 0 };
  }

  async registrarIntento(correo: string, ip: string, exito: boolean): Promise<void> {
    await this.db.consultar('INSERT INTO intento_acceso (correo, ip, exito) VALUES ($1, $2, $3)', [
      correo.slice(0, 160),
      ip.slice(0, 64),
      exito,
    ]);
    // Limpieza ligera de registros viejos
    await this.db.consultar(`DELETE FROM intento_acceso WHERE creado_en < now() - interval '30 days'`);
  }

  async crearSesion(s: NuevaSesion): Promise<void> {
    await this.db.consultar(
      `INSERT INTO sesion (id, usuario_id, centro_activo_id, expira_en, ip, agente)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [s.idHash, s.usuarioId, s.centroActivoId, s.expiraEn, s.ip.slice(0, 64), s.agente.slice(0, 300)],
    );
  }

  async usuarioDeSesion(
    idHash: string,
    ahora: Date,
    nuevoVencimiento: Date,
    vencimientoAbsolutoMs: number,
  ): Promise<UsuarioSesion | null> {
    const [f] = await this.db.consultar<FilaSesion>(
      `WITH s AS (
         UPDATE sesion
            SET ultimo_uso = $2, expira_en = $3
          WHERE id = $1 AND expira_en > $2
            AND creada_en > $2::timestamptz - ($4::bigint * interval '1 millisecond')
         RETURNING usuario_id, centro_activo_id
       )
       SELECT u.id, u.numero, u.nombre_completo, u.correo, u.es_global, u.debe_cambiar, u.centro_id,
              r.id AS rol_id, r.nombre AS rol_nombre,
              COALESCE((SELECT array_agg(rp.permiso) FROM rol_permiso rp WHERE rp.rol_id = u.rol_id), '{}') AS permisos,
              c.id AS centro_activo_id, c.nombre AS centro_activo_nombre
       FROM s
       JOIN usuario u ON u.id = s.usuario_id
       JOIN centro_operacion c ON c.id = s.centro_activo_id
       LEFT JOIN rol r ON r.id = u.rol_id
       WHERE u.activo AND (c.activo OR u.es_global)`,
      [idHash, ahora, nuevoVencimiento, vencimientoAbsolutoMs],
    );
    if (!f) return null;
    return {
      id: f.id,
      numero: f.numero,
      nombreCompleto: f.nombre_completo,
      correo: f.correo,
      esGlobal: f.es_global,
      rol: f.rol_id === null ? null : { id: f.rol_id, nombre: f.rol_nombre ?? '' },
      permisos: f.permisos.filter(esPermiso),
      centroId: f.centro_id,
      centroActivo: { id: f.centro_activo_id, nombre: f.centro_activo_nombre },
      debeCambiarContrasena: f.debe_cambiar,
    };
  }

  async eliminarSesion(idHash: string): Promise<void> {
    await this.db.consultar('DELETE FROM sesion WHERE id = $1', [idHash]);
  }

  async eliminarSesionesDe(usuarioId: number, exceptoIdHash?: string): Promise<void> {
    await this.db.consultar('DELETE FROM sesion WHERE usuario_id = $1 AND id IS DISTINCT FROM $2', [
      usuarioId,
      exceptoIdHash ?? null,
    ]);
  }

  async hashDeUsuario(usuarioId: number): Promise<string | null> {
    const [fila] = await this.db.consultar<{ hash: string }>('SELECT hash_contrasena AS hash FROM usuario WHERE id = $1', [
      usuarioId,
    ]);
    return fila?.hash ?? null;
  }

  async cambiarContrasena(usuarioId: number, hash: string): Promise<void> {
    await this.db.consultar('UPDATE usuario SET hash_contrasena = $2, debe_cambiar = FALSE WHERE id = $1', [usuarioId, hash]);
  }

  async cambiarCentroActivo(idHash: string, centroId: number): Promise<boolean> {
    const filas = await this.db.consultar(
      `UPDATE sesion SET centro_activo_id = $2
        WHERE id = $1 AND EXISTS (SELECT 1 FROM centro_operacion WHERE id = $2) RETURNING id`,
      [idHash, centroId],
    );
    return filas.length > 0;
  }

  async marcarAcceso(usuarioId: number): Promise<void> {
    await this.db.consultar('UPDATE usuario SET ultimo_acceso = now() WHERE id = $1', [usuarioId]);
  }

  async existeUsuarioGlobal(): Promise<boolean> {
    return (await this.db.consultar('SELECT 1 FROM usuario WHERE es_global')).length > 0;
  }

  crearUsuarioGlobal(d: { correo: string; hash: string; nombre1: string; apellido1: string }): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        `INSERT INTO usuario (centro_id, rol_id, es_global, numero, nombre1, apellido1, correo, hash_contrasena, debe_cambiar)
         VALUES ((SELECT min(id) FROM centro_operacion), NULL, TRUE, 0, $1, $2, $3, $4, TRUE)
         RETURNING id`,
        [d.nombre1, d.apellido1, d.correo, d.hash],
      );
      // Las pestañas que existían antes de los usuarios pasan al usuario global.
      await tx.consultar('UPDATE grupo SET usuario_id = $1 WHERE usuario_id IS NULL', [fila!.id]);
      return fila!.id;
    });
  }
}
