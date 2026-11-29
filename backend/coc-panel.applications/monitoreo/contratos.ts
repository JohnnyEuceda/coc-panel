import type { MonitorDeViaje } from '../../coc-panel.domain/monitoreo/Monitoreo';

/** Contrato: lo implementa coc-panel.infrastructure (el usuario sale del contexto de la petición). */
export interface RepositorioMonitoreo {
  /** Extiende el tramo vigente de cada proceso o abre uno nuevo. */
  registrarLatido(procesoIds: readonly number[], toleranciaMin: number): Promise<void>;
  monitoresDeViaje(viajeId: number): Promise<MonitorDeViaje[]>;
}
