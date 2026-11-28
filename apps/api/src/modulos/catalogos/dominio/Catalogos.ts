/** Opciones para formularios (selects). Modelo de lectura, no entidades. */
export interface OpcionMotorista {
  readonly id: number;
  readonly nombre: string;
  readonly proveedor: string;
}

export interface OpcionUnidad {
  readonly id: number;
  readonly placa: string;
  readonly tipo: string;
  readonly proveedor: string;
}

export interface OpcionUbicacion {
  readonly id: number;
  readonly nombre: string;
  readonly tipo: string;
}

export interface Catalogos {
  readonly motoristas: OpcionMotorista[];
  readonly unidades: OpcionUnidad[];
  readonly ubicaciones: OpcionUbicacion[];
}

export interface RepositorioCatalogos {
  obtener(): Promise<Catalogos>;
}
