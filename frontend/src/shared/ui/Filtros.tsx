import type { Direccion } from '../hooks/useFiltros';
import { IconoOrdenAZ, IconoOrdenZA, IconoQuitarFiltros, TAM_ICONO } from './iconos';

/** Encabezado de columna que ordena A→Z y, al pulsar de nuevo, Z→A. */
export function EncabezadoOrden({ etiqueta, direccion, onAlternar }: { etiqueta: string; direccion: Direccion; onAlternar: () => void }) {
  const Icono = direccion === 'asc' ? IconoOrdenAZ : IconoOrdenZA;
  return (
    <th aria-sort={direccion === 'asc' ? 'ascending' : 'descending'}>
      <button className="th-orden" onClick={onAlternar} title={direccion === 'asc' ? 'Orden A→Z (clic para Z→A)' : 'Orden Z→A (clic para A→Z)'}>
        {etiqueta} <Icono size={14} />
      </button>
    </th>
  );
}

/** Quita todos los filtros de una vista. Muestra cuántos hay activos. */
export function BotonQuitarFiltros({ activos, onQuitar }: { activos: number; onQuitar: () => void }) {
  return (
    <div className="filtros__acciones">
      <button className="boton boton--fantasma" onClick={onQuitar} disabled={activos === 0}>
        <IconoQuitarFiltros size={TAM_ICONO} /> Quitar filtros{activos > 0 ? ` (${activos})` : ''}
      </button>
    </div>
  );
}
