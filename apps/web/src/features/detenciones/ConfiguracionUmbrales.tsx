import { useEffect, useState } from 'react';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoAgregar, IconoBorrar, IconoCronometro, TAM_ICONO } from '../../shared/ui/iconos';
import type { Proceso } from '../procesos/tipos';
import { apiDetenciones } from './api';
import type { Umbral, UmbralConfigurado } from './tipos';

interface Props {
  procesos: Proceso[];
  umbrales: UmbralConfigurado[];
  onGuardado: (umbrales: UmbralConfigurado[]) => void;
}

const GLOBAL = 'global';

/**
 * Tiempos del cronómetro. La regla global aplica a todos los procesos; un
 * proceso puede tener su propia regla que reemplaza a la global.
 */
export function ConfiguracionUmbrales({ procesos, umbrales, onGuardado }: Props) {
  const [alcance, setAlcance] = useState<string>(GLOBAL);
  const [filas, setFilas] = useState<Umbral[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const procesoId = alcance === GLOBAL ? null : Number(alcance);

  useEffect(() => {
    setFilas(umbrales.filter((u) => u.procesoId === procesoId).map(({ minutos, mensaje: m }) => ({ minutos, mensaje: m })));
    setError(null);
  }, [alcance, umbrales, procesoId]);

  const cambiar = (indice: number, cambio: Partial<Umbral>) =>
    setFilas((previas) => previas.map((f, i) => (i === indice ? { ...f, ...cambio } : f)));

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      onGuardado(await apiDetenciones.reemplazarUmbrales(procesoId, filas));
      setMensaje('Guardado');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const usaGlobal = procesoId !== null && filas.length === 0;

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <div>
          <h2 className="con-icono">
            <IconoCronometro size={18} strokeWidth={1.75} /> Tiempos del cronómetro de detención
          </h2>
          <p className="nota">A cada tiempo, el panel suena, notifica y muestra el mensaje.</p>
        </div>
      </div>

      <label className="campo campo--limitado">
        <span>Aplicar a</span>
        <select value={alcance} onChange={(e) => setAlcance(e.target.value)}>
          <option value={GLOBAL}>Regla global (todos los procesos)</option>
          {procesos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre} {umbrales.some((u) => u.procesoId === p.id) ? '· regla propia' : ''}
            </option>
          ))}
        </select>
      </label>

      {usaGlobal && <p className="nota">Este proceso usa la regla global. Agrega tiempos para darle una regla propia.</p>}

      <table className="tabla tabla--compacta">
        <thead>
          <tr>
            <th style={{ width: 110 }}>Minutos</th>
            <th>Qué hacer (mensaje del aviso)</th>
            <th style={{ width: 48 }} />
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              <td>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={f.minutos}
                  onChange={(e) => cambiar(i, { minutos: Number(e.target.value) })}
                />
              </td>
              <td>
                <input type="text" maxLength={200} value={f.mensaje} onChange={(e) => cambiar(i, { mensaje: e.target.value })} />
              </td>
              <td>
                <BotonIcono
                  icono={IconoBorrar}
                  etiqueta="Quitar tiempo"
                  peligro
                  onClick={() => setFilas((p) => p.filter((_, j) => j !== i))}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="fila-botones">
        <button
          className="boton boton--secundario"
          onClick={() => {
            const mayor = Math.max(0, ...filas.map((f) => f.minutos));
            setFilas((p) => [...p, { minutos: mayor + 5, mensaje: '' }]);
          }}
        >
          <IconoAgregar size={TAM_ICONO} /> Agregar tiempo
        </button>
        {procesoId !== null && filas.length > 0 && (
          <button className="boton boton--fantasma" onClick={() => setFilas([])}>
            Volver a la regla global
          </button>
        )}
        <button className="boton" onClick={guardar} disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        {mensaje && <span className="texto-exito">{mensaje}</span>}
      </div>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
