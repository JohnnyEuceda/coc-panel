import { useCallback, useEffect, useState } from 'react';

/**
 * Carga datos de la API con estado de carga/error y una función para recargar.
 * `clave` cambia → vuelve a cargar.
 */
export function useCarga<T>(cargar: () => Promise<T>, clave = '') {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const funcion = useCallback(cargar, [clave]);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await funcion());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [funcion]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return { datos, error, cargando, recargar };
}
