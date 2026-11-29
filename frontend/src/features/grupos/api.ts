import { pedir } from '../../shared/api/http';

export interface Grupo {
  id: number;
  nombre: string;
  orden: number;
  procesoIds: number[];
}

export const apiGrupos = {
  listar: () => pedir<Grupo[]>('/grupos'),
  crear: (nombre: string) => pedir<Grupo>('/grupos', { metodo: 'POST', cuerpo: { nombre, procesoIds: [] } }),
  renombrar: (id: number, nombre: string) => pedir<void>(`/grupos/${id}`, { metodo: 'PUT', cuerpo: { nombre } }),
  asignarProcesos: (id: number, procesoIds: number[]) =>
    pedir<void>(`/grupos/${id}/procesos`, { metodo: 'PUT', cuerpo: { procesoIds } }),
  eliminar: (id: number) => pedir<void>(`/grupos/${id}`, { metodo: 'DELETE' }),
};
