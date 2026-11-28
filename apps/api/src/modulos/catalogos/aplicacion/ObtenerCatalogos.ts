import type { Catalogos, RepositorioCatalogos } from '../dominio/Catalogos';

export class ObtenerCatalogos {
  constructor(private readonly repositorio: RepositorioCatalogos) {}

  ejecutar(): Promise<Catalogos> {
    return this.repositorio.obtener();
  }
}
