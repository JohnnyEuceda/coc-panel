/**
 * Estadísticas históricas. Todo se calcula sobre viajes del periodo elegido
 * (por hora de salida, en la zona horaria del centro), sin cancelados.
 * Los rankings usan viajes FINALIZADOS: son historia, no operación en vivo.
 */
export const PERIODOS = ['hoy', 'semana', 'mes', 'anio'] as const;
export type Periodo = (typeof PERIODOS)[number];

export interface ElementoTop {
  readonly id: number;
  readonly nombre: string;
  readonly valor: number;
  /** Dato secundario (minutos detenido, duración promedio, etc.). */
  readonly extra: number | null;
}

export interface ResumenFinalizados {
  readonly finalizados: number;
  readonly duracionPromedioMin: number | null;
  readonly conDetencion: number;
  readonly detenciones: number;
  readonly minutosDetenido: number;
}

export interface Tops {
  readonly motoristasViajes: ElementoTop[];
  readonly motoristasDetenciones: ElementoTop[];
  readonly unidadesDetenciones: ElementoTop[];
  readonly empresasDetenido: ElementoTop[];
  readonly rutas: ElementoTop[];
}

export interface Estadisticas {
  readonly periodo: Periodo;
  readonly conteos: Record<Periodo, number>;
  readonly resumen: ResumenFinalizados;
  readonly porProceso: { id: number; nombre: string; color: string; valor: number }[];
  /** 24 valores: salidas por hora del día (0–23). */
  readonly porHora: number[];
  readonly tops: Tops;
}

/** Convierte [{hora, valor}] (solo horas con datos) en 24 posiciones. */
export function completarHoras(datos: readonly { hora: number; valor: number }[]): number[] {
  return Array.from({ length: 24 }, (_, h) => datos.find((x) => x.hora === h)?.valor ?? 0);
}
