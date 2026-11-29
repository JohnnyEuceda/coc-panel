import type { UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';

/** Usuario con su hash, solo para el inicio de sesión. */
export interface CredencialUsuario {
  readonly id: number;
  readonly correo: string;
  readonly hash: string;
  readonly activo: boolean;
  readonly centroActivo: boolean;
}

export interface NuevaSesion {
  readonly idHash: string;
  readonly usuarioId: number;
  readonly centroActivoId: number;
  readonly expiraEn: Date;
  readonly ip: string;
  readonly agente: string;
}

/**
 * Persistencia de autenticación. Se ejecuta en contexto de sistema (sin RLS),
 * porque al iniciar sesión todavía no se conoce el centro.
 */
export interface RepositorioAcceso {
  credencialPorCorreo(correo: string): Promise<CredencialUsuario | null>;
  centroDeUsuario(usuarioId: number): Promise<number>;
  fallosRecientes(
    correo: string,
    ip: string,
    desde: Date,
  ): Promise<{ porCorreoIp: number; porCorreo: number; porIp: number }>;
  registrarIntento(correo: string, ip: string, exito: boolean): Promise<void>;
  crearSesion(sesion: NuevaSesion): Promise<void>;
  /** Usuario de una sesión vigente (y extiende su vencimiento por inactividad). */
  usuarioDeSesion(idHash: string, ahora: Date, nuevoVencimiento: Date, vencimientoAbsolutoMs: number): Promise<UsuarioSesion | null>;
  eliminarSesion(idHash: string): Promise<void>;
  eliminarSesionesDe(usuarioId: number, exceptoIdHash?: string): Promise<void>;
  hashDeUsuario(usuarioId: number): Promise<string | null>;
  cambiarContrasena(usuarioId: number, hash: string): Promise<void>;
  cambiarCentroActivo(idHash: string, centroId: number): Promise<boolean>;
  marcarAcceso(usuarioId: number): Promise<void>;
  existeUsuarioGlobal(): Promise<boolean>;
  crearUsuarioGlobal(datos: { correo: string; hash: string; nombre1: string; apellido1: string }): Promise<number>;
}


/** Puerto para hashear contraseñas (implementación: scrypt). */
export interface HasherContrasenas {
  hashear(contrasena: string): Promise<string>;
  verificar(contrasena: string, hash: string): Promise<boolean>;
}
