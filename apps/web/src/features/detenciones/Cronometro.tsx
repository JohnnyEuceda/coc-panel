import { formatearDuracion } from '../../shared/lib/formato';
import type { Umbral } from './tipos';
import { estadoCronometro } from './umbrales';

interface Props {
  inicioEn: string;
  ahora: number;
  umbrales: Umbral[];
}

/** Cronómetro de una detención con el siguiente paso del protocolo. */
export function Cronometro({ inicioEn, ahora, umbrales }: Props) {
  const estado = estadoCronometro(Date.parse(inicioEn), ahora, umbrales);
  const ultimo = estado.alcanzados.at(-1);

  return (
    <div className={`cronometro cronometro--${estado.nivel}`}>
      <span className="cronometro__tiempo">⏱ {formatearDuracion(estado.segundos)}</span>
      <span className="cronometro__paso">
        {ultimo ? `👉 ${ultimo.mensaje}` : 'Detenido'}
        {estado.siguiente && (
          <small> · a los {estado.siguiente.minutos} min: {estado.siguiente.mensaje}</small>
        )}
      </span>
    </div>
  );
}
