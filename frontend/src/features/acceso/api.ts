import { pedir } from '../../shared/api/http';

export type Permiso =
  | 'monitoreo.ver'
  | 'viajes.crear'
  | 'viajes.operar'
  | 'viajes.comentar'
  | 'viajes.editar_en_ruta'
  | 'viajes.editar_finalizados'
  | 'viajes.borrar'
  | 'historial.ver'
  | 'estadisticas.ver'
  | 'exportar'
  | 'catalogos.ver'
  | 'catalogos.editar'
  | 'catalogos.borrar'
  | 'motoristas.lista_negra'
  | 'motoristas.quitar_lista_negra'
  | 'unidades.acceso_gps'
  | 'configuracion.procesos'
  | 'configuracion.tiempos'
  | 'usuarios.gestionar';

export interface UsuarioSesion {
  id: number;
  numero: number;
  nombreCompleto: string;
  correo: string;
  esGlobal: boolean;
  rol: { id: number; nombre: string } | null;
  permisos: Permiso[];
  centroId: number;
  centroActivo: { id: number; nombre: string };
  debeCambiarContrasena: boolean;
}

export const apiAcceso = {
  sesion: () => pedir<UsuarioSesion | null>('/auth/sesion'),
  iniciar: (correo: string, contrasena: string) =>
    pedir<UsuarioSesion>('/auth/login', { metodo: 'POST', cuerpo: { correo, contrasena } }),
  cerrar: () => pedir<void>('/auth/logout', { metodo: 'POST', cuerpo: {} }),
  cambiarContrasena: (actual: string, nueva: string) =>
    pedir<UsuarioSesion>('/auth/cambiar-contrasena', { metodo: 'POST', cuerpo: { actual, nueva } }),
  cambiarCentro: (centroId: number) =>
    pedir<UsuarioSesion>('/auth/centro-activo', { metodo: 'POST', cuerpo: { centroId } }),
};
