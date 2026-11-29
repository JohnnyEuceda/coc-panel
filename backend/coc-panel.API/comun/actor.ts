import { NoAutenticado } from '../../coc-panel.domain/comun/errores';
import type { UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';

/** Usuario autenticado de la petición (la capa de seguridad ya lo validó). */
export function actorDe(request: { usuario: UsuarioSesion | null }): UsuarioSesion {
  if (!request.usuario) throw new NoAutenticado('Inicia sesión para continuar.');
  return request.usuario;
}
