import { pedir } from '../../shared/api/http';

export interface Unidad {
  id: number;
  placa: string;
  registro: string | null;
  tipo: { id: number; nombre: string };
  empresa: { id: number; nombre: string };
  proceso: { id: number; nombre: string; color: string };
  activo: boolean;
}

export interface DatosUnidad {
  placa: string;
  registro: string;
  tipoUnidadId: number;
  empresaId: number;
  procesoId: number;
  activo: boolean;
}

export const apiUnidades = {
  listar: () => pedir<Unidad[]>('/unidades'),
  tipos: () => pedir<{ id: number; nombre: string }[]>('/tipos-unidad'),
  guardar: (id: number | null, d: DatosUnidad) => {
    const cuerpo = { ...d, registro: d.registro.trim() || null };
    return id === null
      ? pedir<{ id: number }>('/unidades', { metodo: 'POST', cuerpo })
      : pedir<void>(`/unidades/${id}`, { metodo: 'PUT', cuerpo });
  },
  eliminar: (id: number) => pedir<void>(`/unidades/${id}`, { metodo: 'DELETE' }),
};
