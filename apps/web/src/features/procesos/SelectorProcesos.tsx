import type { CSSProperties } from 'react';
import type { Proceso } from './tipos';

interface Props {
  procesos: Proceso[];
  seleccionados: number[];
  onAlternar: (id: number) => void;
  /** Resalta la fila unos segundos (al crear una pestaña nueva). */
  resaltar?: boolean;
  /** Conteo de viajes en ruta por proceso, para mostrarlo en el chip. */
  conteos?: Map<number, number>;
}

/** Chips de procesos: clic para incluir o quitar el proceso de la pestaña. */
export function SelectorProcesos({ procesos, seleccionados, onAlternar, resaltar, conteos }: Props) {
  const elegidos = new Set(seleccionados);

  return (
    <div className={`selector__chips ${resaltar ? 'selector__chips--resaltado' : ''}`}>
      {procesos.map((p) => {
        const activo = elegidos.has(p.id);
        const conteo = conteos?.get(p.id) ?? 0;
        return (
          <button
            key={p.id}
            className={`chip ${activo ? 'chip--activo' : ''}`}
            style={{ '--color-proceso': p.color } as CSSProperties}
            onClick={() => onAlternar(p.id)}
            aria-pressed={activo}
          >
            <span className="chip__punto" />
            {p.nombre}
            {conteo > 0 && <span className="chip__conteo">{conteo}</span>}
          </button>
        );
      })}
    </div>
  );
}
