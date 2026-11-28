import { useState } from 'react';

export interface DatoBarra {
  id: number;
  etiqueta: string;
  /** Color de identidad del proceso (solo para el punto junto al nombre). */
  color: string;
  valor: number;
}

interface Props {
  datos: DatoBarra[];
  unidad: string;
}

/**
 * Barras horizontales de una sola serie (magnitud), ordenadas de mayor a menor.
 * Las barras usan un solo tono validado (--dato); el color del proceso aparece
 * solo como punto de identidad junto al nombre. Hover: valor y % del total.
 */
export function GraficoBarras({ datos, unidad }: Props) {
  const [enfocado, setEnfocado] = useState<number | null>(null);
  const ordenados = [...datos].sort((a, b) => b.valor - a.valor);
  const maximo = Math.max(1, ...ordenados.map((d) => d.valor));
  const total = ordenados.reduce((s, d) => s + d.valor, 0);

  if (ordenados.length === 0) return <p className="vacio">Sin procesos activos.</p>;

  return (
    <div className="barras" role="list">
      {ordenados.map((d) => {
        const porcentaje = total > 0 ? Math.round((d.valor / total) * 100) : 0;
        return (
          <div
            key={d.id}
            className="barras__fila"
            role="listitem"
            aria-label={`${d.etiqueta}: ${d.valor} ${unidad}`}
            onMouseEnter={() => setEnfocado(d.id)}
            onMouseLeave={() => setEnfocado(null)}
          >
            <span className="barras__nombre" title={d.etiqueta}>
              <span className="punto" style={{ background: d.color }} aria-hidden />
              {d.etiqueta}
            </span>
            <span className="barras__pista">
              <span className="barras__barra" style={{ width: `${(d.valor / maximo) * 100}%` }} />
              <span className="barras__valor">{d.valor}</span>
            </span>
            {enfocado === d.id && (
              <span className="barras__tooltip">
                {d.etiqueta}: {d.valor} {unidad} · {porcentaje}% del total
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
