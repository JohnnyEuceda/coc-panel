import { useEffect, useRef } from 'react';
import { pedir } from '../../shared/api/http';

export interface MonitorDeViaje {
  id: number;
  numero: number;
  nombreCompleto: string;
  desde: string;
  hasta: string;
}

export const apiMonitoreo = {
  latido: (procesoIds: number[]) => pedir<void>('/monitoreo/latido', { metodo: 'POST', cuerpo: { procesoIds } }),
  monitoresDeViaje: (viajeId: number) => pedir<MonitorDeViaje[]>(`/monitoreo/viajes/${viajeId}`),
};

const LATIDO_MS = 60_000;

/**
 * Mientras la pantalla de Monitoreo está abierta, avisa cada minuto qué
 * procesos tiene el operador en su pestaña. Con eso la API registra quién
 * monitoreó cada viaje y en qué horario (responsabilidad del turno).
 */
export function useLatidoMonitoreo(procesoIds: number[]): void {
  const actuales = useRef(procesoIds);
  actuales.current = procesoIds;
  const clave = [...procesoIds].sort((a, b) => a - b).join(',');

  // Al cambiar de pestaña o de procesos: latido inmediato.
  useEffect(() => {
    if (clave) apiMonitoreo.latido(clave.split(',').map(Number)).catch(() => undefined);
  }, [clave]);

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      if (actuales.current.length > 0) apiMonitoreo.latido(actuales.current).catch(() => undefined);
    }, LATIDO_MS);
    return () => window.clearInterval(intervalo);
  }, []);
}
