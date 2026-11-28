import type { Proceso } from './Proceso';

/** Puerto de salida: el dominio define qué necesita; la infraestructura lo implementa. */
export interface RepositorioProcesos {
  listarActivos(): Promise<Proceso[]>;
}
