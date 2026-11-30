import { pedir } from '../../shared/api/http';

export interface Empresa {
  id: number;
  nombre: string;
  comentarios: string | null;
  activo: boolean;
  procesoIds: number[];
  motoristas: number;
  motoristasActivos: number;
  unidades: number;
  unidadesActivas: number;
}

/** Al desactivar una empresa: cuántos motoristas y unidades quedaron inactivos. */
export interface DependientesDesactivados {
  motoristas: number;
  unidades: number;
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
  actualizar: (id: number, d: DatosEmpresa) =>
    pedir<DependientesDesactivados>(`/empresas/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminar: (id: number) => pedir<void>(`/empresas/${id}`, { metodo: 'DELETE' }),
};
