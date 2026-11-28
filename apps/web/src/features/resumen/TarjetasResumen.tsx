import type { CSSProperties } from 'react';
import { pedir } from '../../shared/api/http';

export interface ResumenProceso {
  id: number;
  nombre: string;
  color: string;
  enRuta: number;
  detenidos: number;
  hoy: number;
  semana: number;
  mes: number;
  anio: number;
}

export interface Resumen {
  porProceso: ResumenProceso[];
  totales: Omit<ResumenProceso, 'id' | 'nombre' | 'color'>;
}

export const apiResumen = {
  obtener: () => pedir<Resumen>('/resumen'),
};

interface Props {
  resumen: Resumen | null;
  /** Procesos visibles en la pestaña actual (las tarjetas por proceso se filtran). */
  procesoIds: number[];
}

/** Resumen global: totales y una tarjeta por proceso. */
export function TarjetasResumen({ resumen, procesoIds }: Props) {
  if (!resumen) return null;
  const t = resumen.totales;
  const visibles = resumen.porProceso.filter((p) => procesoIds.includes(p.id));

  const totales: { etiqueta: string; valor: number; clase?: string }[] = [
    { etiqueta: 'En ruta', valor: t.enRuta },
    { etiqueta: 'Detenidos', valor: t.detenidos, clase: t.detenidos > 0 ? 'kpi--peligro' : '' },
    { etiqueta: 'Hoy', valor: t.hoy },
    { etiqueta: 'Esta semana', valor: t.semana },
    { etiqueta: 'Este mes', valor: t.mes },
    { etiqueta: 'Este año', valor: t.anio },
  ];

  return (
    <section className="resumen" aria-label="Resumen">
      <div className="resumen__totales">
        {totales.map((k) => (
          <div key={k.etiqueta} className={`kpi ${k.clase ?? ''}`}>
            <span className="kpi__valor">{k.valor}</span>
            <span className="kpi__etiqueta">{k.etiqueta}</span>
          </div>
        ))}
      </div>
      {visibles.length > 0 && (
        <div className="resumen__procesos">
          {visibles.map((p) => (
            <article
              key={p.id}
              className={`tarjeta-proceso ${p.detenidos > 0 ? 'tarjeta-proceso--alerta' : ''}`}
              style={{ '--color-proceso': p.color } as CSSProperties}
            >
              <h3>{p.nombre}</h3>
              <dl>
                <div>
                  <dt>En ruta</dt>
                  <dd>{p.enRuta}</dd>
                </div>
                <div>
                  <dt>Detenidos</dt>
                  <dd className={p.detenidos > 0 ? 'texto-peligro' : ''}>{p.detenidos}</dd>
                </div>
                <div>
                  <dt>Hoy</dt>
                  <dd>{p.hoy}</dd>
                </div>
                <div>
                  <dt>Mes</dt>
                  <dd>{p.mes}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
