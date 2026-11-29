import type { LucideIcon } from 'lucide-react';
import type { Permiso } from '../features/acceso/api';
import {
  IconoCentros,
  IconoConfiguracion,
  IconoEmpresas,
  IconoEstadisticas,
  IconoHistorial,
  IconoMonitoreo,
  IconoMotoristas,
  IconoPlanteles,
  IconoRoles,
  IconoUnidades,
  IconoUsuarios,
} from '../shared/ui/iconos';

export type Vista =
  | 'monitoreo'
  | 'estadisticas'
  | 'historial'
  | 'motoristas'
  | 'unidades'
  | 'empresas'
  | 'planteles'
  | 'usuarios'
  | 'roles'
  | 'centros'
  | 'configuracion';

export interface ItemMenu {
  id: Vista;
  etiqueta: string;
  icono: LucideIcon;
  /** Permisos que habilitan la pantalla (alcanza con uno). Sin lista = cualquiera. */
  permisos?: Permiso[];
  /** Solo el usuario global (dueño de la plataforma). */
  soloGlobal?: boolean;
}

/** Menú lateral: secciones agrupadas. Agregar una pantalla = agregar un item aquí. */
export const MENU: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: 'Operación',
    items: [
      { id: 'monitoreo', etiqueta: 'Monitoreo', icono: IconoMonitoreo, permisos: ['monitoreo.ver'] },
      { id: 'estadisticas', etiqueta: 'Estadísticas', icono: IconoEstadisticas, permisos: ['estadisticas.ver'] },
      { id: 'historial', etiqueta: 'Historial de viajes', icono: IconoHistorial, permisos: ['historial.ver'] },
    ],
  },
  {
    grupo: 'Catálogos',
    items: [
      { id: 'motoristas', etiqueta: 'Motoristas', icono: IconoMotoristas, permisos: ['catalogos.ver'] },
      { id: 'unidades', etiqueta: 'Unidades', icono: IconoUnidades, permisos: ['catalogos.ver'] },
      { id: 'empresas', etiqueta: 'Empresas', icono: IconoEmpresas, permisos: ['catalogos.ver'] },
      { id: 'planteles', etiqueta: 'Planteles', icono: IconoPlanteles, permisos: ['catalogos.ver'] },
    ],
  },
  {
    grupo: 'Sistema',
    items: [
      { id: 'usuarios', etiqueta: 'Usuarios', icono: IconoUsuarios, permisos: ['usuarios.gestionar'] },
      { id: 'roles', etiqueta: 'Roles y permisos', icono: IconoRoles, soloGlobal: true },
      { id: 'centros', etiqueta: 'Centros de monitoreo', icono: IconoCentros, soloGlobal: true },
      { id: 'configuracion', etiqueta: 'Configuración', icono: IconoConfiguracion },
    ],
  },
];

export const ITEMS_MENU: ItemMenu[] = MENU.flatMap((g) => g.items);

/** Menú visible para un usuario según sus permisos. */
export function menuPara(esGlobal: boolean, puede: (p: Permiso) => boolean) {
  const visible = (i: ItemMenu) => (i.soloGlobal ? esGlobal : !i.permisos || i.permisos.some(puede));
  return MENU.map((g) => ({ ...g, items: g.items.filter(visible) })).filter((g) => g.items.length > 0);
}
