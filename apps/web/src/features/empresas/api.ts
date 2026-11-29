import { pedir } from '../../shared/api/http';

export interface Empresa {
  id: number;
  nombre: string;
  comentarios: string | null;
  activo: boolean;
  procesoIds: number[];
}

export interface DatosEmpresa {
  nombre: string;
  comentarios: string | null;
  activo: boolean;
  procesoIds: number[];
}

export const apiEmpresas = {
  listar: () => pedir<Empresa[]>('/empresas'),
  crear: (d: DatosEmpresa) => pedir<{ id: number }>('/empresas', { metodo: 'POST', cuerpo: d }),
  actualizar: (id: number, d: DatosEmpresa) => pedir<void>(`/empresas/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminar: (id: number) => pedir<void>(`/empresas/${id}`, { metodo: 'DELETE' }),
};
