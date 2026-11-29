import { useState } from 'react';
import { compararTexto } from '../lib/texto';

export type Direccion = 'asc' | 'desc';

/**
 * Filtros acumulables "tipo Excel" + orden por nombre A→Z / Z→A.
 * `vacios` define los valores sin filtro; `activos` cuenta cuántos hay puestos.
 */
export function useFiltros<F extends Record<string, string>>(vacios: F) {
  const [filtros, setFiltros] = useState<F>(vacios);
  const [direccion, setDireccion] = useState<Direccion>('asc');

  const cambiar = (cambio: Partial<F>) => setFiltros((f) => ({ ...f, ...cambio }));
  const quitarTodos = () => setFiltros(vacios);
  const activos = (Object.keys(vacios) as (keyof F)[]).filter((k) => filtros[k] !== vacios[k]).length;

  const alternarOrden = () => setDireccion((d) => (d === 'asc' ? 'desc' : 'asc'));
  const ordenar = <T,>(lista: readonly T[], texto: (x: T) => string): T[] =>
    [...lista].sort((a, b) => (direccion === 'asc' ? 1 : -1) * compararTexto(texto(a), texto(b)));

  return { filtros, cambiar, quitarTodos, activos, direccion, alternarOrden, ordenar };
}
