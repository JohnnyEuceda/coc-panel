import { pedir } from '../../shared/api/http';

export type Rol = 'ORIGEN' | 'DESTINO';

export interface Plantel {
  id: number;
  nombre: string;
  activo: boolean;
  roles: { procesoId: number; rol: Rol }[];
}

export type DatosPlantel = Omit<Plantel, 'id'>;

export const apiPlanteles = {
  listar: () => pedir<Plantel[]>('/planteles'),
  guardar: (id: number | null, d: DatosPlantel) =>
    id === null
      ? pedir<{ id: number }>('/planteles', { metodo: 'POST', cuerpo: d })
      : pedir<void>(`/planteles/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminar: (id: number) => pedir<void>(`/planteles/${id}`, { metodo: 'DELETE' }),
};
