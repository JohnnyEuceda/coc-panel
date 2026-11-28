import { useEffect, useState } from 'react';

/**
 * Hora actual que se refresca cada segundo, corregida con la diferencia
 * respecto al reloj del servidor (desfaseMs).
 */
export function useAhora(desfaseMs = 0): number {
  const [ahora, setAhora] = useState(() => Date.now() + desfaseMs);

  useEffect(() => {
    setAhora(Date.now() + desfaseMs);
    const intervalo = window.setInterval(() => setAhora(Date.now() + desfaseMs), 1000);
    return () => window.clearInterval(intervalo);
  }, [desfaseMs]);

  return ahora;
}
