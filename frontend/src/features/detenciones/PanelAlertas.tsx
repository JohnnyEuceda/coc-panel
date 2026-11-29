import type { CSSProperties } from 'react';
import { formatearHora } from '../../shared/lib/formato';
import { IconoAlerta } from '../../shared/ui/iconos';
import type { Alerta } from './useAlertasDetencion';

interface Props {
  alertas: Alerta[];
  onDescartar: (clave: string) => void;
}

/** Tarjetas de aviso: "DEMO-003 · 5 min detenido — Llamar al motorista". */
export function PanelAlertas({ alertas, onDescartar }: Props) {
  if (alertas.length === 0) return null;

  return (
    <section className="alertas" aria-live="assertive">
      {alertas.map((a) => (
        <article
          key={a.clave}
          className={`alerta ${a.urgente ? 'alerta--urgente' : ''}`}
          style={{ '--color-proceso': a.color } as CSSProperties}
        >
          <div className="alerta__cuerpo">
            <IconoAlerta className="alerta__icono" size={20} strokeWidth={1.75} />
            <div>
              <strong>
                {a.placa} · {a.minutos} min detenido
              </strong>
              <span className="alerta__proceso">{a.proceso}</span>
              <p className="alerta__mensaje">{a.mensaje}</p>
            </div>
          </div>
          <div className="alerta__lado">
            <small>{formatearHora(new Date(a.creadaEn).toISOString())}</small>
            <button className="boton boton--fantasma" onClick={() => onDescartar(a.clave)}>
              Entendido
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
