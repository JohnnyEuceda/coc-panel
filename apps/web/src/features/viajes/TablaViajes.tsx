import type { CSSProperties } from 'react';
import { formatearDuracion, formatearHora } from '../../shared/lib/formato';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import {
  IconoDetener,
  IconoEditar,
  IconoLlegada,
  IconoReanudar,
  IconoTelefono,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { Cronometro } from '../detenciones/Cronometro';
import type { UmbralConfigurado } from '../detenciones/tipos';
import { estadoCronometro, resolverUmbrales } from '../detenciones/umbrales';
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
}

/** Todos los viajes en ruta de los procesos visibles, en una sola tabla. */
export function TablaViajes({ viajes, umbrales, ahora, ocupado, onDetener, onReanudar, onEditar, onFinalizar }: Props) {
  if (viajes.length === 0) {
    return <p className="vacio">No hay viajes en ruta para los procesos de esta pestaña.</p>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>#</th>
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
            return (
              <tr
                key={v.id}
                className={`fila ${nivel ? `fila--${nivel}` : ''}`}
                style={{ '--color-proceso': v.proceso.color } as CSSProperties}
              >
                <td className="mono sub">{v.id}</td>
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
                <td>
                  {v.motorista.nombre}
                  {v.motorista.telefono && (
                    <small className="sub">
                      <IconoTelefono size={12} /> {v.motorista.telefono}
                    </small>
                  )}
                </td>
                <td>
                  {v.origen.nombre} → {v.destino.nombre}
                  {v.observaciones && <small className="sub">{v.observaciones}</small>}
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
                <td className="acciones">
                  {det ? (
                    <button className="boton boton--exito" disabled={deshabilitado} onClick={() => onReanudar(v)}>
                      <IconoReanudar size={TAM_ICONO} /> Reanudó
                    </button>
                  ) : (
                    <button className="boton boton--peligro" disabled={deshabilitado} onClick={() => onDetener(v)}>
                      <IconoDetener size={TAM_ICONO} /> Detenido
                    </button>
                  )}
                  <BotonIcono icono={IconoEditar} etiqueta="Editar viaje" disabled={deshabilitado} onClick={() => onEditar(v)} />
                  <BotonIcono
                    icono={IconoLlegada}
                    etiqueta="Llegó a destino"
                    disabled={deshabilitado}
                    onClick={() => onFinalizar(v)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
