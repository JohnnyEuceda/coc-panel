import type { Periodo, ResumenFinalizados, Tops } from '../../coc-panel.domain/estadisticas/Estadisticas';

/** Filtro común: periodo y "solo lo que monitoreé yo" (usuario de la petición). */
export interface FiltroEstadisticas {
  readonly periodo: Periodo;
  readonly mio: boolean;
}

/** Contrato: lo implementa coc-panel.infrastructure. */
export interface RepositorioEstadisticas {
  conteos(mio: boolean): Promise<Record<Periodo, number>>;
  resumen(f: FiltroEstadisticas): Promise<ResumenFinalizados>;
  porProceso(f: FiltroEstadisticas): Promise<{ id: number; nombre: string; color: string; valor: number }[]>;
  porHora(f: FiltroEstadisticas): Promise<{ hora: number; valor: number }[]>;
  tops(f: FiltroEstadisticas): Promise<Tops>;
}
