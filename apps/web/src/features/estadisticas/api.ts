import { pedir } from '../../shared/api/http';

export interface ResumenProceso {
  id: number;
  nombre: string;
  color: string;
  enRuta: number;
  detenidos: number;
  hoy: number;
  semana: number;
  mes: number;
  anio: number;
}

export interface Resumen {
  porProceso: ResumenProceso[];
  totales: Omit<ResumenProceso, 'id' | 'nombre' | 'color'>;
}

export type Periodo = 'hoy' | 'semana' | 'mes' | 'anio';

export const PERIODOS: { id: Periodo; etiqueta: string }[] = [
  { id: 'hoy', etiqueta: 'Hoy' },
  { id: 'semana', etiqueta: 'Esta semana' },
  { id: 'mes', etiqueta: 'Este mes' },
  { id: 'anio', etiqueta: 'Este año' },
];

export const apiEstadisticas = {
  resumen: () => pedir<Resumen>('/resumen'),
};
