import { pedir } from '../../shared/api/http';

export type Periodo = 'hoy' | 'semana' | 'mes' | 'anio';

export const PERIODOS: { id: Periodo; etiqueta: string }[] = [
  { id: 'hoy', etiqueta: 'Hoy' },
  { id: 'semana', etiqueta: 'Esta semana' },
  { id: 'mes', etiqueta: 'Este mes' },
  { id: 'anio', etiqueta: 'Este año' },
];

export interface ElementoTop {
  id: number;
  nombre: string;
  valor: number;
  /** Dato secundario (minutos detenido, duración promedio…). */
  extra: number | null;
}

export interface Estadisticas {
  periodo: Periodo;
  conteos: Record<Periodo, number>;
  resumen: {
    finalizados: number;
    duracionPromedioMin: number | null;
    conDetencion: number;
    detenciones: number;
    minutosDetenido: number;
  };
  porProceso: { id: number; nombre: string; color: string; valor: number }[];
  /** 24 valores: salidas por hora del día (0–23). */
  porHora: number[];
  tops: {
    motoristasViajes: ElementoTop[];
    motoristasDetenciones: ElementoTop[];
    unidadesDetenciones: ElementoTop[];
    empresasDetenido: ElementoTop[];
    rutas: ElementoTop[];
  };
}

export const apiEstadisticas = {
  obtener: (periodo: Periodo, mio: boolean) =>
    pedir<Estadisticas>(`/estadisticas?periodo=${periodo}&mio=${mio}`),
};
