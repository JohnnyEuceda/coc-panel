import type { LucideIcon } from 'lucide-react';
import {
  IconoConfiguracion,
  IconoEmpresas,
  IconoEstadisticas,
  IconoHistorial,
  IconoMonitoreo,
  IconoMotoristas,
  IconoPlanteles,
  IconoUnidades,
} from '../shared/ui/iconos';

export type Vista =
  | 'monitoreo'
  | 'estadisticas'
  | 'historial'
  | 'motoristas'
  | 'unidades'
  | 'empresas'
  | 'planteles'
  | 'configuracion';

export interface ItemMenu {
  id: Vista;
  etiqueta: string;
  icono: LucideIcon;
}

/** Menú lateral: secciones agrupadas. Agregar una pantalla = agregar un item aquí. */
export const MENU: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: 'Operación',
    items: [
      { id: 'monitoreo', etiqueta: 'Monitoreo', icono: IconoMonitoreo },
      { id: 'estadisticas', etiqueta: 'Estadísticas', icono: IconoEstadisticas },
      { id: 'historial', etiqueta: 'Historial de viajes', icono: IconoHistorial },
    ],
  },
  {
    grupo: 'Catálogos',
    items: [
      { id: 'motoristas', etiqueta: 'Motoristas', icono: IconoMotoristas },
      { id: 'unidades', etiqueta: 'Unidades', icono: IconoUnidades },
      { id: 'empresas', etiqueta: 'Empresas', icono: IconoEmpresas },
      { id: 'planteles', etiqueta: 'Planteles', icono: IconoPlanteles },
    ],
  },
  {
    grupo: 'Sistema',
    items: [{ id: 'configuracion', etiqueta: 'Configuración', icono: IconoConfiguracion }],
  },
];

export const ITEMS_MENU: ItemMenu[] = MENU.flatMap((g) => g.items);
