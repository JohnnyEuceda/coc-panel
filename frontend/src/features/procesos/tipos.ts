export interface Proceso {
  id: number;
  codigo: string | null;
  nombre: string;
  color: string;
  activo: boolean;
  orden: number;
}

export interface DatosProceso {
  nombre: string;
  color: string;
  activo: boolean;
}
