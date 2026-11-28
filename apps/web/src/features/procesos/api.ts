import { pedir } from '../../shared/api/http';
import type { DatosProceso, Proceso } from './tipos';

export const apiProcesos = {
  /** Incluye los inactivos (la pantalla decide cuáles mostrar). */
  listar: () => pedir<Proceso[]>('/procesos?incluirInactivos=true'),
  crear: (datos: DatosProceso) => pedir<{ id: number }>('/procesos', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id: number, datos: DatosProceso) => pedir<void>(`/procesos/${id}`, { metodo: 'PUT', cuerpo: datos }),
  eliminar: (id: number) => pedir<void>(`/procesos/${id}`, { metodo: 'DELETE' }),
};
