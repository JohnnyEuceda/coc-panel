import type { Proceso } from '../dominio/Proceso';
import type { RepositorioProcesos } from '../dominio/RepositorioProcesos';

/** Caso de uso: lista los procesos activos en el orden configurado. */
export class ListarProcesos {
  constructor(private readonly repositorio: RepositorioProcesos) {}

  ejecutar(): Promise<Proceso[]> {
    return this.repositorio.listarActivos();
  }
}
