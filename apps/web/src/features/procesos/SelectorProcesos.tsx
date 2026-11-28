import type { CSSProperties } from 'react';
import { enlaceBitacoraDelDia } from './bitacora';
import type { Proceso } from './tipos';

interface Props {
  procesos: Proceso[];
  seleccionados: number[];
  onCambiar: (ids: number[]) => void;
}

/** Selección de procesos: chips individuales + botones por grupo (1, 2, 3). */
export function SelectorProcesos({ procesos, seleccionados, onCambiar }: Props) {
  const elegidos = new Set(seleccionados);

  const grupos = new Map<string, { nombre: string; ids: number[] }>();
  for (const p of procesos) {
    const clave = p.grupo?.codigo ?? 'sin-grupo';
    const grupo = grupos.get(clave) ?? { nombre: p.grupo?.nombre ?? 'Sin grupo', ids: [] };
    grupo.ids.push(p.id);
    grupos.set(clave, grupo);
  }

  const alternar = (id: number) => {
    const nuevo = new Set(elegidos);
    if (nuevo.has(id)) nuevo.delete(id);
    else nuevo.add(id);
    onCambiar([...nuevo]);
  };

  const soloGrupo = (ids: number[]) => onCambiar(ids);
  const hoy = new Date();

  return (
    <section className="tarjeta selector">
      <div className="selector__acciones">
        <span className="etiqueta">Grupos:</span>
        {[...grupos.entries()].map(([clave, g]) => (
          <button key={clave} className="boton boton--secundario" onClick={() => soloGrupo(g.ids)}>
            {g.nombre}
          </button>
        ))}
        <button className="boton boton--secundario" onClick={() => onCambiar(procesos.map((p) => p.id))}>
          Todos
        </button>
        <button className="boton boton--fantasma" onClick={() => onCambiar([])}>
          Ninguno
        </button>
      </div>

      <div className="selector__chips">
        {procesos.map((p) => {
          const activo = elegidos.has(p.id);
          return (
            <span key={p.id} className="chip-grupo">
              <button
                className={`chip ${activo ? 'chip--activo' : ''}`}
                style={{ '--color-proceso': p.color } as CSSProperties}
                onClick={() => alternar(p.id)}
                aria-pressed={activo}
                title={p.grupo ? `Grupo ${p.grupo.codigo}` : 'Sin grupo'}
              >
                <span className="chip__punto" />
                {p.nombre}
              </button>
              {activo && p.plantillaBitacora && (
                <a
                  className="chip__bitacora"
                  href={enlaceBitacoraDelDia(p.plantillaBitacora, hoy)}
                  target="_blank"
                  rel="noreferrer"
                  title="Abrir la bitácora de hoy"
                >
                  📄 Excel de hoy
                </a>
              )}
            </span>
          );
        })}
      </div>
    </section>
  );
}
