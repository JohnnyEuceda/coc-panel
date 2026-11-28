import { useCallback, useEffect, useRef, useState } from 'react';
import { notificar, sonarAlerta } from '../../shared/lib/avisos';
import type { Viaje } from '../viajes/tipos';
import type { UmbralConfigurado } from './tipos';
import { estadoCronometro, resolverUmbrales } from './umbrales';

export interface Alerta {
  clave: string;
  viajeId: number;
  placa: string;
  proceso: string;
  color: string;
  minutos: number;
  mensaje: string;
  urgente: boolean;
  creadaEn: number;
}

const CLAVE_AVISADAS = 'coc.alertas.avisadas';
const MAX_AVISADAS = 500;

function leerAvisadas(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLAVE_AVISADAS) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/**
 * Vigila las detenciones activas y dispara un aviso (sonido, notificación y
 * tarjeta en pantalla) la primera vez que cada detención cruza cada umbral.
 * Recuerda lo ya avisado para no repetir al recargar la página.
 */
export function useAlertasDetencion(viajes: Viaje[], umbrales: UmbralConfigurado[], ahora: number) {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const avisadas = useRef<Set<string>>(leerAvisadas());

  useEffect(() => {
    const nuevas: Alerta[] = [];

    for (const viaje of viajes) {
      const det = viaje.detencionActiva;
      if (!det) continue;
      const propios = resolverUmbrales(umbrales, viaje.proceso.id);
      const estado = estadoCronometro(Date.parse(det.inicioEn), ahora, propios);

      estado.alcanzados.forEach((umbral, indice) => {
        const clave = `${det.id}:${umbral.minutos}`;
        if (avisadas.current.has(clave)) return;
        avisadas.current.add(clave);
        nuevas.push({
          clave,
          viajeId: viaje.id,
          placa: viaje.unidad.placa,
          proceso: viaje.proceso.nombre,
          color: viaje.proceso.color,
          minutos: umbral.minutos,
          mensaje: umbral.mensaje,
          urgente: indice === propios.length - 1,
          creadaEn: ahora,
        });
      });
    }

    if (nuevas.length > 0) {
      // Conserva solo las últimas claves para que el almacenamiento no crezca sin límite.
      const recientes = [...avisadas.current].slice(-MAX_AVISADAS);
      avisadas.current = new Set(recientes);
      localStorage.setItem(CLAVE_AVISADAS, JSON.stringify(recientes));

      sonarAlerta(nuevas.some((a) => a.urgente));
      for (const a of nuevas) {
        notificar(`⏱ ${a.placa} · ${a.minutos} min detenido`, `${a.proceso}: ${a.mensaje}`, a.clave);
      }
      setAlertas((previas) => [...nuevas, ...previas]);
    }
  }, [viajes, umbrales, ahora]);

  const descartar = useCallback((clave: string) => {
    setAlertas((previas) => previas.filter((a) => a.clave !== clave));
  }, []);

  const descartarDeViaje = useCallback((viajeId: number) => {
    setAlertas((previas) => previas.filter((a) => a.viajeId !== viajeId));
  }, []);

  return { alertas, descartar, descartarDeViaje };
}
