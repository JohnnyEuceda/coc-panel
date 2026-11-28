import type { EstadoViaje, FiltroViajes, NuevoViaje, ViajeDetalle } from './Viaje';

export interface RepositorioViajes {
  listar(filtro: FiltroViajes): Promise<ViajeDetalle[]>;
  registrar(viaje: NuevoViaje): Promise<number>;
  obtenerEstado(id: number): Promise<EstadoViaje | null>;
  /** Marca el viaje como finalizado y cierra su detención abierta, si la hay. */
  finalizar(id: number, llegadaEn: Date): Promise<void>;
}
