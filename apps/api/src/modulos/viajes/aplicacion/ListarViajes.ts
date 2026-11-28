import type { FiltroViajes, ViajeDetalle } from '../dominio/Viaje';
import type { RepositorioViajes } from '../dominio/RepositorioViajes';

/** Lista los viajes de los procesos seleccionados, ordenados por proceso y salida. */
export class ListarViajes {
  constructor(private readonly repositorio: RepositorioViajes) {}

  async ejecutar(filtro: FiltroViajes): Promise<ViajeDetalle[]> {
    if (filtro.procesoIds.length === 0) return [];
    return this.repositorio.listar(filtro);
  }
}
