import { useState } from 'react';
import { formatearDuracion, formatearHora } from '../../shared/lib/formato';
import { Modal } from '../../shared/ui/Modal';
import { IconoLlegada } from '../../shared/ui/iconos';
import { apiViajes } from './api';
import type { Viaje } from './tipos';

interface Props {
  viaje: Viaje;
  onFinalizado: () => void;
  onCerrar: () => void;
}

/** Confirmar llegada a destino, con un comentario final opcional. */
export function DialogoFinalizar({ viaje, onFinalizado, onCerrar }: Props) {
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const aceptar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await apiViajes.finalizar(viaje.id, comentario.trim() || null);
      onFinalizado();
    } catch (e) {
      setError((e as Error).message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo="Llegó a destino"
      icono={IconoLlegada}
      onCerrar={onCerrar}
      ancho={560}
      pie={
        <>
          <button className="boton boton--fantasma" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="boton boton--exito" onClick={aceptar} disabled={enviando}>
            {enviando ? 'Guardando…' : 'Aceptar'}
          </button>
        </>
      }
    >
      <p>
        <strong>{viaje.unidad.placa}</strong> · {viaje.motorista.nombre}
        <br />
        {viaje.origen.nombre} → {viaje.destino.nombre}
        <br />
        <small className="nota">
          Salió {formatearHora(viaje.salidaEn)} · {formatearDuracion((Date.now() - Date.parse(viaje.salidaEn)) / 1000)} en ruta
          {viaje.detencionActiva && ' · la detención en curso se cerrará'}
        </small>
      </p>
      <label className="campo">
        <span>Comentario u observación final (opcional)</span>
        <textarea rows={3} maxLength={500} value={comentario} onChange={(e) => setComentario(e.target.value)} autoFocus />
      </label>
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
