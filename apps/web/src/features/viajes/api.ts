import { pedir } from '../../shared/api/http';
import type { Catalogos, NuevoViaje, RespuestaViajes } from './tipos';

export const apiViajes = {
  listarEnRuta: (procesoIds: number[]) =>
    pedir<RespuestaViajes>(`/viajes?estado=EN_RUTA&procesoIds=${procesoIds.join(',')}`),

  registrar: (viaje: NuevoViaje) => pedir<{ id: number }>('/viajes', { metodo: 'POST', cuerpo: viaje }),

  finalizar: (id: number) => pedir<void>(`/viajes/${id}/finalizar`, { metodo: 'POST', cuerpo: {} }),

  catalogos: () => pedir<Catalogos>('/catalogos'),
};
