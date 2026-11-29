import { pedir } from '../../shared/api/http';

export type Rol = 'ORIGEN' | 'DESTINO';

export interface Plantel {
  id: number;
  nombre: string;
  tipo: { id: number; nombre: string } | null;
  latitud: number | null;
  longitud: number | null;
  enlaceMapa: string | null;
  comentarios: string | null;
  activo: boolean;
  roles: { procesoId: number; rol: Rol }[];
}

export interface DatosPlantel {
  nombre: string;
  tipoPlantelId: number;
  latitud: number | null;
  longitud: number | null;
  enlaceMapa: string | null;
  comentarios: string | null;
  activo: boolean;
  roles: { procesoId: number; rol: Rol }[];
}

export const apiPlanteles = {
  listar: () => pedir<Plantel[]>('/planteles'),
  guardar: (id: number | null, d: DatosPlantel) =>
    id === null
      ? pedir<{ id: number }>('/planteles', { metodo: 'POST', cuerpo: d })
      : pedir<void>(`/planteles/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminar: (id: number) => pedir<void>(`/planteles/${id}`, { metodo: 'DELETE' }),
};

/** Enlace para abrir en el mapa: el guardado, o uno armado con las coordenadas. */
export function enlaceDelMapa(p: Pick<Plantel, 'enlaceMapa' | 'latitud' | 'longitud'>): string | null {
  if (p.enlaceMapa) return p.enlaceMapa;
  if (p.latitud !== null && p.longitud !== null) return `https://www.google.com/maps?q=${p.latitud},${p.longitud}`;
  return null;
}
