/** Usuario de un centro tal como se lista en "Usuarios". */
export interface Usuario {
  readonly id: number;
  readonly numero: number;
  readonly nombre1: string;
  readonly nombre2: string | null;
  readonly apellido1: string;
  readonly apellido2: string | null;
  readonly nombreCompleto: string;
  readonly correo: string;
  readonly telefono: string | null;
  readonly rol: { id: number; nombre: string } | null;
  readonly esGlobal: boolean;
  readonly activo: boolean;
  readonly debeCambiarContrasena: boolean;
  readonly ultimoAcceso: string | null;
}

export interface DatosUsuario {
  readonly nombre1: string;
  readonly nombre2: string | null;
  readonly apellido1: string;
  readonly apellido2: string | null;
  readonly correo: string;
  readonly telefono: string | null;
  readonly rolId: number;
  readonly activo: boolean;
}

/** Lo mínimo para decidir si un actor puede tocar a un usuario. */
export interface UsuarioObjetivo {
  readonly id: number;
  readonly centroId: number;
  readonly esGlobal: boolean;
  readonly permisosRol: readonly string[];
}

