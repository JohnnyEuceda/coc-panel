import type { IncluirEnOpciones, OpcionesViaje, RepositorioCatalogos } from '../dominio/Catalogos';

export class ObtenerOpcionesViaje {
  constructor(private readonly repositorio: RepositorioCatalogos) {}

  ejecutar(procesoId: number, incluir: IncluirEnOpciones): Promise<OpcionesViaje> {
    return this.repositorio.opcionesViaje(procesoId, incluir);
  }
}
