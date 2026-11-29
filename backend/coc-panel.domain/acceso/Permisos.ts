/**
 * Catálogo de permisos (debe coincidir con la tabla "permiso" de la base).
 * Los roles son combinaciones de estos permisos; el usuario global los tiene todos.
 */
export const PERMISOS = [
  'monitoreo.ver',
  'viajes.crear',
  'viajes.operar',
  'viajes.comentar',
  'viajes.editar_en_ruta',
  'viajes.editar_finalizados',
  'viajes.borrar',
  'historial.ver',
  'estadisticas.ver',
  'exportar',
  'catalogos.ver',
  'catalogos.editar',
  'catalogos.borrar',
  'motoristas.lista_negra',
  'motoristas.quitar_lista_negra',
  'unidades.acceso_gps',
  'configuracion.procesos',
  'configuracion.tiempos',
  'usuarios.gestionar',
] as const;

export type Permiso = (typeof PERMISOS)[number];

export function esPermiso(valor: string): valor is Permiso {
  return (PERMISOS as readonly string[]).includes(valor);
}

/** Usuario autenticado tal como lo ve el resto de la API. */
export interface UsuarioSesion {
  readonly id: number;
  readonly numero: number;
  readonly nombreCompleto: string;
  readonly correo: string;
  readonly esGlobal: boolean;
  readonly rol: { id: number; nombre: string } | null;
  readonly permisos: readonly Permiso[];
  /** Centro "de casa" del usuario. */
  readonly centroId: number;
  /** Centro en el que trabaja ahora (el global puede cambiarlo). */
  readonly centroActivo: { id: number; nombre: string };
  readonly debeCambiarContrasena: boolean;
}

export function tienePermiso(usuario: Pick<UsuarioSesion, 'esGlobal' | 'permisos'>, permiso: Permiso): boolean {
  return usuario.esGlobal || usuario.permisos.includes(permiso);
}

/**
 * Regla anti-escalamiento: un usuario solo puede asignar un rol cuyos permisos
 * tenga él mismo. El global puede asignar cualquiera.
 */
export function puedeAsignarRol(
  actor: Pick<UsuarioSesion, 'esGlobal' | 'permisos'>,
  permisosDelRol: readonly string[],
): boolean {
  if (actor.esGlobal) return true;
  return permisosDelRol.every((p) => esPermiso(p) && actor.permisos.includes(p));
}
