export interface GrupoInforme {
  id: number;
  codigo: string;
  nombre: string;
}

export interface Proceso {
  id: number;
  codigo: string;
  nombre: string;
  color: string;
  grupo: GrupoInforme | null;
  plantillaBitacora: string | null;
  orden: number;
}
