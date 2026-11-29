import { useEffect, useState } from 'react';

/** useState que se guarda en localStorage (preferencias del monitor en este equipo). */
export function usePersistente<T>(clave: string, inicial: T): [T, (valor: T | ((previo: T) => T)) => void] {
  const [valor, setValor] = useState<T>(() => {
    try {
      const guardado = window.localStorage.getItem(clave);
      return guardado === null ? inicial : (JSON.parse(guardado) as T);
    } catch {
      return inicial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      /* almacenamiento lleno o bloqueado: no es crítico */
    }
  }, [clave, valor]);

  return [valor, setValor];
}
