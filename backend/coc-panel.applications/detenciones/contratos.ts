import type { Detencion } from '../../coc-panel.domain/detenciones/Detencion';
import type { Umbral, UmbralConfigurado } from '../../coc-panel.domain/detenciones/Umbral';

export interface RepositorioDetenciones {
  obtener(id: number): Promise<Detencion | null>;
  obtenerActivaDeViaje(viajeId: number): Promise<Detencion | null>;
  /** Guarda una detención nueva y devuelve su id. */
  crear(detencion: Detencion): Promise<number>;
  guardarFin(detencion: Detencion): Promise<void>;
}

export interface RepositorioUmbrales {
  listar(): Promise<UmbralConfigurado[]>;
  /** Reemplaza todos los umbrales de una regla (procesoId null = global). */
  reemplazar(procesoId: number | null, umbrales: readonly Umbral[]): Promise<void>;
}

/**
 * Lo único que este slice necesita saber de un viaje. Se define aquí
 * (Dependency Inversion) para no acoplarse al slice de viajes.
 */
export interface ConsultaViajes {
  /** null si el viaje no existe. */
  estaEnRuta(viajeId: number): Promise<boolean | null>;
}
