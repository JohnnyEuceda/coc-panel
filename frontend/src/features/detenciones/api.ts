import { pedir } from '../../shared/api/http';
import type { Umbral, UmbralConfigurado } from './tipos';

export const apiDetenciones = {
  iniciar: (viajeId: number, motivo?: string) =>
    pedir<{ id: number; inicioEn: string }>(`/viajes/${viajeId}/detenciones`, {
      metodo: 'POST',
      cuerpo: { motivo: motivo ?? null },
    }),

  finalizar: (detencionId: number, motivo?: string) =>
    pedir<{ minutos: number }>(`/detenciones/${detencionId}/finalizar`, {
      metodo: 'POST',
      cuerpo: { motivo: motivo ?? null },
    }),

  listarUmbrales: () => pedir<UmbralConfigurado[]>('/umbrales-detencion'),

  reemplazarUmbrales: (procesoId: number | null, umbrales: Umbral[]) =>
    pedir<UmbralConfigurado[]>('/umbrales-detencion', { metodo: 'PUT', cuerpo: { procesoId, umbrales } }),
};
