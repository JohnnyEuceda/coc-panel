import { pedir } from '../../shared/api/http';

export interface Centro {
  id: number;
  nombre: string;
  pais: string;
  activo: boolean;
  usuarios: number;
}

export type DatosCentro = Pick<Centro, 'nombre' | 'pais' | 'activo'>;

export const apiCentros = {
  listar: () => pedir<Centro[]>('/centros'),
  crear: (d: DatosCentro) => pedir<{ id: number }>('/centros', { metodo: 'POST', cuerpo: d }),
  actualizar: (id: number, d: DatosCentro) => pedir<void>(`/centros/${id}`, { metodo: 'PUT', cuerpo: d }),
};
