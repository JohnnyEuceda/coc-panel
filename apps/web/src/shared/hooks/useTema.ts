import { useEffect } from 'react';
import { usePersistente } from './usePersistente';

export type Tema = 'claro' | 'oscuro';

function temaInicial(): Tema {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
}

/** Modo día / noche. Se guarda en el equipo y se aplica con data-tema en <html>. */
export function useTema(): [Tema, () => void] {
  const [tema, setTema] = usePersistente<Tema>('coc.tema', temaInicial());

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  return [tema, () => setTema((t) => (t === 'claro' ? 'oscuro' : 'claro'))];
}
