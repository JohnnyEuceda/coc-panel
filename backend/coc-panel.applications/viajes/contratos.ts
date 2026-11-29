import type { ComentarioViaje, DatosEdicionViaje, EstadoViaje, FiltroHistorial, FiltroViajes, HechosViaje, NuevoViaje, PaginaHistorial, ViajeDetalle, ViajeEditable } from '../../coc-panel.domain/viajes/Viaje';

export interface RepositorioViajes {
  listar(filtro: FiltroViajes): Promise<ViajeDetalle[]>;
  historial(filtro: FiltroHistorial): Promise<PaginaHistorial>;
  obtener(id: number): Promise<ViajeEditable | null>;
  obtenerEstado(id: number): Promise<EstadoViaje | null>;
  registrar(viaje: NuevoViaje): Promise<number>;
  actualizar(id: number, datos: DatosEdicionViaje): Promise<void>;
  /** Marca el viaje como finalizado y cierra su detención abierta, si la hay. */
  finalizar(id: number, llegadaEn: Date, observacionFinal: string | null): Promise<void>;
  eliminar(id: number): Promise<boolean>;
  listarComentarios(viajeId: number): Promise<ComentarioViaje[]>;
  agregarComentario(viajeId: number, texto: string, en: Date): Promise<ComentarioViaje>;
}

/** Hechos de los catálogos que necesitan las reglas de un viaje. */
export interface ConsultaReglasViaje {
  hechos(viaje: NuevoViaje): Promise<HechosViaje>;
}
