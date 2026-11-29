import { useEffect, useState } from 'react';
import { formatearFechaHora, formatearHora, formatearMinutos } from '../../shared/lib/formato';
import { IconoComentario, IconoEnviar, IconoMonitoreadoPor, IconoTelefono, TAM_ICONO } from '../../shared/ui/iconos';
import { useSesion } from '../acceso/sesion';
import { apiMonitoreo, type MonitorDeViaje } from '../monitoreo/api';
import { apiViajes } from './api';
import type { ComentarioViaje, Viaje } from './tipos';

interface Props {
  viaje: Viaje;
  /** Se llama al agregar un comentario (para refrescar el contador de la tabla). */
  onComentarioAgregado?: () => void;
}

/**
 * Viaje desplegado en modo lectura + bitácora de comentarios del viaje.
 * Los comentarios solo se agregan (quedan como historial); se usa igual en
 * Monitoreo y en el Historial.
 */
export function DetalleViaje({ viaje: v, onComentarioAgregado }: Props) {
  const [comentarios, setComentarios] = useState<ComentarioViaje[] | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monitores, setMonitores] = useState<MonitorDeViaje[] | null>(null);
  const { puede } = useSesion();

  useEffect(() => {
    apiViajes.comentarios(v.id).then(setComentarios, (e: Error) => setError(e.message));
    apiMonitoreo.monitoresDeViaje(v.id).then(setMonitores, () => setMonitores([]));
  }, [v.id]);

  const agregar = async () => {
    if (!texto.trim()) return;
    setEnviando(true);
    setError(null);
    try {
      const nuevo = await apiViajes.agregarComentario(v.id, texto);
      setComentarios((c) => [...(c ?? []), nuevo]);
      setTexto('');
      onComentarioAgregado?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const duracion = v.llegadaEn ? (Date.parse(v.llegadaEn) - Date.parse(v.salidaEn)) / 60_000 : null;

  return (
    <div className="detalle-viaje">
      <dl className="detalle-viaje__datos">
        <div>
          <dt>Viaje</dt>
          <dd>
            #{v.id} · {v.proceso.nombre}
          </dd>
        </div>
        <div>
          <dt>Unidad</dt>
          <dd>
            {v.unidad.placa}
            {v.unidad.registro ? ` · Reg ${v.unidad.registro}` : ''} · {v.unidad.tipo}
          </dd>
        </div>
        <div>
          <dt>Empresa</dt>
          <dd>{v.empresa.nombre}</dd>
        </div>
        <div>
          <dt>Motorista</dt>
          <dd>
            {v.motorista.nombre}
            {v.motorista.telefono && (
              <span className="sub">
                <IconoTelefono size={12} /> {v.motorista.telefono}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Ruta</dt>
          <dd>
            {v.origen.nombre} → {v.destino.nombre}
          </dd>
        </div>
        <div>
          <dt>Salida</dt>
          <dd>{formatearFechaHora(v.salidaEn)}</dd>
        </div>
        {v.llegadaEn && (
          <div>
            <dt>Llegada</dt>
            <dd>
              {formatearFechaHora(v.llegadaEn)}
              {duracion !== null && <span className="sub">Duración {formatearMinutos(duracion)}</span>}
            </dd>
          </div>
        )}
        <div>
          <dt>Detenciones</dt>
          <dd>
            {v.detenciones.cantidad === 0
              ? 'Ninguna'
              : `${v.detenciones.cantidad} · ${formatearMinutos(v.detenciones.minutos)} en total`}
          </dd>
        </div>
        <div className="detalle-viaje__ancho">
          <dt className="con-icono">
            <IconoMonitoreadoPor size={12} /> Monitoreado por
          </dt>
          <dd>
            {monitores === null && 'Cargando…'}
            {monitores?.length === 0 && 'Nadie lo tuvo en su pantalla de Monitoreo.'}
            {monitores && monitores.length > 0 && (
              <span className="monitores">
                {monitores.map((m) => (
                  <span key={m.id} className="monitores__item">
                    <strong>{m.nombreCompleto}</strong>
                    {m.numero > 0 && <span className="mono"> #{m.numero}</span>}
                    <span className="sub-linea">
                      {' '}
                      {formatearHora(m.desde)} – {formatearHora(m.hasta)}
                    </span>
                  </span>
                ))}
              </span>
            )}
          </dd>
        </div>
        {v.observaciones && (
          <div className="detalle-viaje__ancho">
            <dt>Observaciones</dt>
            <dd>{v.observaciones}</dd>
          </div>
        )}
        {v.observacionFinal && (
          <div className="detalle-viaje__ancho">
            <dt>Comentario al finalizar</dt>
            <dd>{v.observacionFinal}</dd>
          </div>
        )}
      </dl>

      <section className="detalle-viaje__comentarios" aria-label="Comentarios del viaje">
        <h3 className="con-icono">
          <IconoComentario size={TAM_ICONO} /> Comentarios del viaje
        </h3>
        {comentarios === null && !error && <p className="nota">Cargando…</p>}
        {comentarios?.length === 0 && <p className="nota">Sin comentarios todavía.</p>}
        {comentarios && comentarios.length > 0 && (
          <ol className="comentarios">
            {comentarios.map((c) => (
              <li key={c.id}>
                <time>{formatearFechaHora(c.creadoEn)}</time>
                <p>{c.texto}</p>
              </li>
            ))}
          </ol>
        )}
        {puede('viajes.comentar') && (
        <div className="comentarios__nuevo">
          <textarea
            rows={2}
            maxLength={1000}
            placeholder="Agregar un comentario (Ctrl + Enter para guardar)"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void agregar();
            }}
          />
          <button className="boton" onClick={() => void agregar()} disabled={enviando || !texto.trim()}>
            <IconoEnviar size={TAM_ICONO} /> Agregar
          </button>
        </div>
        )}
        {error && <p className="error">{error}</p>}
      </section>
    </div>
  );
}
