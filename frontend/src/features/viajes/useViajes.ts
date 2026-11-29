import { useCallback, useEffect, useRef, useState } from 'react';
import { apiViajes } from './api';
import type { Viaje } from './tipos';

const REFRESCO_MS = 15_000;

/**
 * Viajes en ruta de los procesos seleccionados. Se refresca solo cada 15 s
 * (pensado para cuando varios monitores usen el panel a la vez).
 */
export function useViajes(procesoIds: number[]) {
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [desfaseMs, setDesfaseMs] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clave = [...procesoIds].sort((a, b) => a - b).join(',');
  const ultimaPeticion = useRef(0);

  const recargar = useCallback(async () => {
    const ids = clave ? clave.split(',').map(Number) : [];
    const numero = ++ultimaPeticion.current;
    if (ids.length === 0) {
      setViajes([]);
      return;
    }
    setCargando(true);
    try {
      const respuesta = await apiViajes.listarEnRuta(ids);
      if (numero !== ultimaPeticion.current) return; // llegó una respuesta vieja
      setViajes(respuesta.viajes);
      setDesfaseMs(Date.parse(respuesta.servidorAhora) - Date.now());
      setError(null);
    } catch (e) {
      if (numero === ultimaPeticion.current) setError((e as Error).message);
    } finally {
      if (numero === ultimaPeticion.current) setCargando(false);
    }
  }, [clave]);

  useEffect(() => {
    void recargar();
    const intervalo = window.setInterval(() => void recargar(), REFRESCO_MS);
    return () => window.clearInterval(intervalo);
  }, [recargar]);

  return { viajes, desfaseMs, cargando, error, recargar };
}
