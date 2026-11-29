import type { Usuario, DatosUsuario, UsuarioObjetivo } from '../../coc-panel.domain/usuarios/Usuario';

export interface RepositorioUsuarios {
  listar(centroId: number): Promise<Usuario[]>;
  objetivo(id: number): Promise<UsuarioObjetivo | null>;
  /** Permisos de un rol, o null si el rol no existe. */
  permisosDeRol(rolId: number): Promise<string[] | null>;
  /** Crea con el siguiente número consecutivo del centro. */
  crear(centroId: number, datos: DatosUsuario, hash: string): Promise<Usuario>;
  actualizar(id: number, datos: DatosUsuario): Promise<void>;
  fijarContrasenaTemporal(id: number, hash: string): Promise<void>;
  cerrarSesiones(id: number): Promise<void>;
  operadores(centroId: number): Promise<{ id: number; numero: number; nombreCompleto: string; activo: boolean }[]>;
}
