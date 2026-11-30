import { tienePermiso, type Permiso, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';

/**
 * Regla de acceso por ruta:
 *  - 'publico': sin sesión
 *  - 'autenticado': cualquier usuario con sesión
 *  - 'global': solo el usuario global
 *  - Permiso o lista de permisos: alcanza con tener UNO
 */
export type Regla = 'publico' | 'autenticado' | 'global' | Permiso | readonly Permiso[];

/**
 * TABLA ÚNICA Y AUDITABLE de permisos por ruta. Una ruta que NO esté aquí
 * solo la puede usar el usuario global (denegar por defecto).
 * Algunas reglas finas (p. ej. editar viaje finalizado) se revisan además
 * en el caso de uso.
 */
export const POLITICAS: Readonly<Record<string, Regla>> = {
  'GET /salud': 'publico',
  'POST /auth/login': 'publico',
  'POST /auth/logout': 'autenticado',
  'GET /auth/sesion': 'autenticado',
  'POST /auth/cambiar-contrasena': 'autenticado',
  'POST /auth/centro-activo': 'global',

  'GET /procesos': 'autenticado',
  'POST /procesos': 'configuracion.procesos',
  'PUT /procesos/:id': 'configuracion.procesos',
  'DELETE /procesos/:id': 'configuracion.procesos',

  'GET /grupos': 'monitoreo.ver',
  'POST /grupos': 'monitoreo.ver',
  'PUT /grupos/:id': 'monitoreo.ver',
  'PUT /grupos/:id/procesos': 'monitoreo.ver',
  'DELETE /grupos/:id': 'monitoreo.ver',

  'GET /catalogos/viaje': ['viajes.crear', 'viajes.editar_en_ruta', 'viajes.editar_finalizados'],
  'GET /viajes': 'monitoreo.ver',
  'GET /viajes/historial': 'historial.ver',
  'GET /viajes/:id': ['monitoreo.ver', 'historial.ver'],
  'POST /viajes': 'viajes.crear',
  'PUT /viajes/:id': ['viajes.editar_en_ruta', 'viajes.editar_finalizados'],
  'POST /viajes/:id/finalizar': 'viajes.operar',
  'DELETE /viajes/:id': 'viajes.borrar',
  'GET /viajes/:id/comentarios': ['monitoreo.ver', 'historial.ver'],
  'POST /viajes/:id/comentarios': 'viajes.comentar',
  'POST /viajes/:id/detenciones': 'viajes.operar',
  'POST /detenciones/:id/finalizar': 'viajes.operar',
  'GET /umbrales-detencion': 'autenticado',
  'PUT /umbrales-detencion': 'configuracion.tiempos',

  'GET /empresas': 'catalogos.ver',
  'POST /empresas': 'catalogos.editar',
  'PUT /empresas/:id': 'catalogos.editar',
  'DELETE /empresas/:id': 'catalogos.borrar',

  'GET /motoristas': 'catalogos.ver',
  'POST /motoristas': 'catalogos.editar',
  'PUT /motoristas/:id': 'catalogos.editar',
  'PUT /motoristas/:id/activo': 'catalogos.editar',
  'DELETE /motoristas/:id': 'catalogos.borrar',
  'GET /motoristas/:id/lista-negra': 'catalogos.ver',
  'POST /motoristas/:id/lista-negra': 'motoristas.lista_negra',
  'POST /motoristas/:id/lista-negra/levantar': 'motoristas.quitar_lista_negra',

  'GET /unidades': 'catalogos.ver',
  'GET /unidades/:id/acceso-gps': 'unidades.acceso_gps',
  'POST /unidades': 'catalogos.editar',
  'PUT /unidades/:id': 'catalogos.editar',
  'PUT /unidades/:id/activo': 'catalogos.editar',
  'DELETE /unidades/:id': 'catalogos.borrar',
  'GET /tipos-unidad': 'catalogos.ver',
  'POST /tipos-unidad': 'catalogos.editar',
  'PUT /tipos-unidad/:id': 'catalogos.editar',
  'DELETE /tipos-unidad/:id': 'catalogos.borrar',

  'GET /planteles': 'catalogos.ver',
  'POST /planteles': 'catalogos.editar',
  'PUT /planteles/:id': 'catalogos.editar',
  'DELETE /planteles/:id': 'catalogos.borrar',
  'GET /tipos-plantel': 'catalogos.ver',
  'POST /tipos-plantel': 'catalogos.editar',
  'PUT /tipos-plantel/:id': 'catalogos.editar',
  'DELETE /tipos-plantel/:id': 'catalogos.borrar',

  'GET /estadisticas': 'estadisticas.ver',
  'POST /monitoreo/latido': 'monitoreo.ver',
  'GET /monitoreo/viajes/:id': ['monitoreo.ver', 'historial.ver'],
  'GET /operadores': 'autenticado',

  'GET /usuarios': 'usuarios.gestionar',
  'POST /usuarios': 'usuarios.gestionar',
  'PUT /usuarios/:id': 'usuarios.gestionar',
  'POST /usuarios/:id/restablecer-contrasena': 'usuarios.gestionar',
  'GET /roles': 'usuarios.gestionar',
  'GET /permisos': 'usuarios.gestionar',
  'POST /roles': 'global',
  'PUT /roles/:id': 'global',
  'DELETE /roles/:id': 'global',
  'GET /centros': 'global',
  'POST /centros': 'global',
  'PUT /centros/:id': 'global',
};

/** Rutas permitidas aunque el usuario deba cambiar su contraseña. */
export const RUTAS_CON_CONTRASENA_PENDIENTE = new Set([
  'GET /auth/sesion',
  'POST /auth/cambiar-contrasena',
  'POST /auth/logout',
]);

export type Decision = 'permitido' | 'no-autenticado' | 'prohibido' | 'debe-cambiar-contrasena';

/** Decide si un usuario (o nadie) puede usar una ruta. Función pura y probada. */
export function decidirAcceso(clave: string, usuario: UsuarioSesion | null): Decision {
  const regla: Regla = POLITICAS[clave] ?? 'global';
  if (regla === 'publico') return 'permitido';
  if (!usuario) return 'no-autenticado';
  if (usuario.debeCambiarContrasena && !RUTAS_CON_CONTRASENA_PENDIENTE.has(clave)) return 'debe-cambiar-contrasena';
  if (regla === 'autenticado') return 'permitido';
  if (regla === 'global') return usuario.esGlobal ? 'permitido' : 'prohibido';
  const requeridos: readonly Permiso[] = typeof regla === 'string' ? [regla] : regla;
  return requeridos.some((p) => tienePermiso(usuario, p)) ? 'permitido' : 'prohibido';
}
