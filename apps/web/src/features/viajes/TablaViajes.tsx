import { Fragment, useState, type CSSProperties } from 'react';
import { formatearDuracion, formatearHora } from '../../shared/lib/formato';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import {
  IconoComentario,
  IconoContraer,
  IconoDetener,
  IconoEditar,
  IconoExpandir,
  IconoLlegada,
  IconoReanudar,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { Cronometro } from '../detenciones/Cronometro';
import type { UmbralConfigurado } from '../detenciones/tipos';
import { estadoCronometro, resolverUmbrales } from '../detenciones/umbrales';
import { useSesion } from '../acceso/sesion';
import { DetalleViaje } from './DetalleViaje';
import type { Viaje } from './tipos';

interface Props {
  viajes: Viaje[];
  umbrales: UmbralConfigurado[];
  ahora: number;
  ocupado: number | null;
  onDetener: (viaje: Viaje) => void;
  onReanudar: (viaje: Viaje) => void;
  onEditar: (viaje: Viaje) => void;
  onFinalizar: (viaje: Viaje) => void;
  onComentarioAgregado: () => void;
}

const COLUMNAS = 8;

/**
 * Viajes en ruta en una tabla limpia. Al tocar un viaje se despliega en modo
 * lectura con su bitácora de comentarios.
 */
export function TablaViajes(p: Props) {
  const { viajes, umbrales, ahora, ocupado } = p;
  const [abierto, setAbierto] = useState<number | null>(null);
  const { puede } = useSesion();
  const opera = puede('viajes.operar');
  const edita = puede('viajes.editar_en_ruta');

  if (viajes.length === 0) {
    return <p className="vacio">No hay viajes en ruta para los procesos de esta pestaña.</p>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla tabla--monitoreo">
        <thead>
          <tr>
            <th>Proceso</th>
            <th>Unidad</th>
            <th>Motorista</th>
            <th>Ruta</th>
            <th>Salida</th>
            <th>En ruta</th>
            <th>Estado</th>
            <th aria-label="Acciones" />
          </tr>
        </thead>
        <tbody>
          {viajes.map((v) => {
            const det = v.detencionActiva;
            const propios = resolverUmbrales(umbrales, v.proceso.id);
            const nivel = det ? estadoCronometro(Date.parse(det.inicioEn), ahora, propios).nivel : null;
            const deshabilitado = ocupado === v.id;
            const estaAbierto = abierto === v.id;
            return (
              <Fragment key={v.id}>
                <tr
                  className={`fila fila--clic ${nivel ? `fila--${nivel}` : ''} ${estaAbierto ? 'fila--abierta' : ''}`}
                  style={{ '--color-proceso': v.proceso.color } as CSSProperties}
                  onClick={() => setAbierto(estaAbierto ? null : v.id)}
                  aria-expanded={estaAbierto}
                  title="Clic para ver el detalle y los comentarios"
                >
                  <td>
                    <span className="insignia">{v.proceso.nombre}</span>
                  </td>
                  <td>
                    <strong>{v.unidad.placa}</strong>
                    <small className="sub">
                      {v.unidad.registro ? `Reg ${v.unidad.registro} · ` : ''}
                      {v.unidad.tipo} · {v.empresa.nombre}
                    </small>
                  </td>
                  <td>{v.motorista.nombre}</td>
                  <td>
                    {v.origen.nombre} → {v.destino.nombre}
                  </td>
                  <td>{formatearHora(v.salidaEn)}</td>
                  <td className="mono">{formatearDuracion((ahora - Date.parse(v.salidaEn)) / 1000)}</td>
                  <td>
                    {det ? (
                      <Cronometro inicioEn={det.inicioEn} ahora={ahora} umbrales={propios} />
                    ) : (
                      <span className="estado-ruta">En ruta</span>
                    )}
                  </td>
                  <td className="acciones" onClick={(e) => e.stopPropagation()}>
                    {v.comentarios > 0 && (
                      <span className="indicador" title={`${v.comentarios} comentarios`}>
                        <IconoComentario size={14} /> {v.comentarios}
                      </span>
                    )}
                    {opera && (det ? (
                      <button className="boton boton--exito" disabled={deshabilitado} onClick={() => p.onReanudar(v)}>
                        <IconoReanudar size={TAM_ICONO} /> Reanudó
                      </button>
                    ) : (
                      <button className="boton boton--peligro" disabled={deshabilitado} onClick={() => p.onDetener(v)}>
                        <IconoDetener size={TAM_ICONO} /> Detenido
                      </button>
                    ))}
                    {edita && (
                      <BotonIcono icono={IconoEditar} etiqueta="Editar viaje" disabled={deshabilitado} onClick={() => p.onEditar(v)} />
                    )}
                    {opera && (
                      <BotonIcono icono={IconoLlegada} etiqueta="Llegó a destino" disabled={deshabilitado} onClick={() => p.onFinalizar(v)} />
                    )}
                    <BotonIcono
                      icono={estaAbierto ? IconoContraer : IconoExpandir}
                      etiqueta={estaAbierto ? 'Ocultar detalle' : 'Ver detalle y comentarios'}
                      onClick={() => setAbierto(estaAbierto ? null : v.id)}
                    />
                  </td>
                </tr>
                {estaAbierto && (
                  <tr className="fila-detalle">
                    <td colSpan={COLUMNAS}>
                      <DetalleViaje viaje={v} onComentarioAgregado={p.onComentarioAgregado} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
