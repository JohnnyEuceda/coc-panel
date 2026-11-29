import { pedir } from '../../shared/api/http';

export interface Usuario {
  id: number;
  numero: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  nombreCompleto: string;
  correo: string;
  telefono: string | null;
  rol: { id: number; nombre: string } | null;
  activo: boolean;
  debeCambiarContrasena: boolean;
  ultimoAcceso: string | null;
}

export interface DatosUsuario {
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  correo: string;
  telefono: string | null;
  rolId: number;
  activo: boolean;
}

export interface Operador {
  id: number;
  numero: number;
  nombreCompleto: string;
  activo: boolean;
}

export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  permisos: string[];
  usuarios: number;
  asignable: boolean;
}

export interface PermisoCatalogo {
  clave: string;
  grupo: string;
  descripcion: string;
}

export interface DatosRol {
  nombre: string;
  descripcion: string | null;
  permisos: string[];
}

export const apiUsuarios = {
  listar: () => pedir<Usuario[]>('/usuarios'),
  operadores: () => pedir<Operador[]>('/operadores'),
  crear: (d: DatosUsuario) =>
    pedir<{ usuario: Usuario; contrasenaTemporal: string }>('/usuarios', { metodo: 'POST', cuerpo: d }),
  actualizar: (id: number, d: DatosUsuario) => pedir<void>(`/usuarios/${id}`, { metodo: 'PUT', cuerpo: d }),
  restablecer: (id: number) =>
    pedir<{ contrasenaTemporal: string }>(`/usuarios/${id}/restablecer-contrasena`, { metodo: 'POST', cuerpo: {} }),
  roles: () => pedir<Rol[]>('/roles'),
  permisos: () => pedir<PermisoCatalogo[]>('/permisos'),
  crearRol: (d: DatosRol) => pedir<{ id: number }>('/roles', { metodo: 'POST', cuerpo: d }),
  actualizarRol: (id: number, d: DatosRol) => pedir<void>(`/roles/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminarRol: (id: number) => pedir<void>(`/roles/${id}`, { metodo: 'DELETE' }),
};
