import { pedir } from '../../shared/api/http';
import type { Proceso } from './tipos';

export const apiProcesos = {
  listar: () => pedir<Proceso[]>('/procesos'),
};
