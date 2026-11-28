import { useEffect, useState } from 'react';
import type { Proceso } from '../procesos/tipos';
import { apiDetenciones } from './api';
import type { Umbral, UmbralConfigurado } from './tipos';

interface Props {
  procesos: Proceso[];
  umbrales: UmbralConfigurado[];
  onGuardado: (umbrales: UmbralConfigurado[]) => void;
  onCerrar: () => void;
}

const GLOBAL = 'global';

/**
 * Configura los tiempos del cronómetro. La regla global aplica a todos los
 * procesos; un proceso puede tener su propia regla que reemplaza a la global.
 */
export function ConfiguracionUmbrales({ procesos, umbrales, onGuardado, onCerrar }: Props) {
  const [alcance, setAlcance] = useState<string>(GLOBAL);
  const [filas, setFilas] = useState<Umbral[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const procesoId = alcance === GLOBAL ? null : Number(alcance);

  useEffect(() => {
    setFilas(
      umbrales
        .filter((u) => u.procesoId === procesoId)
        .map(({ minutos, mensaje }) => ({ minutos, mensaje })),
    );
    setError(null);
  }, [alcance, umbrales, procesoId]);

  const cambiar = (indice: number, cambio: Partial<Umbral>) =>
    setFilas((previas) => previas.map((f, i) => (i === indice ? { ...f, ...cambio } : f)));

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      onGuardado(await apiDetenciones.reemplazarUmbrales(procesoId, filas));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const usaGlobal = procesoId !== null && filas.length === 0;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-umbrales">
      <div className="modal__contenido">
        <header className="modal__cabecera">
          <h2 id="titulo-umbrales">⏱ Tiempos del cronómetro</h2>
          <button className="boton boton--fantasma" onClick={onCerrar} aria-label="Cerrar">
            ✕
          </button>
        </header>

        <label className="campo">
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

        {usaGlobal && (
          <p className="nota">Este proceso usa la regla global. Agrega umbrales para darle una regla propia.</p>
        )}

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
                  <input
                    type="text"
                    maxLength={200}
                    value={f.mensaje}
                    onChange={(e) => cambiar(i, { mensaje: e.target.value })}
                  />
                </td>
                <td>
                  <button
                    className="boton boton--fantasma"
                    onClick={() => setFilas((p) => p.filter((_, j) => j !== i))}
                    aria-label="Quitar umbral"
                  >
                    🗑
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <button
          className="boton boton--secundario"
          onClick={() => {
            const mayor = Math.max(0, ...filas.map((f) => f.minutos));
            setFilas((p) => [...p, { minutos: mayor + 5, mensaje: '' }]);
          }}
        >
          + Agregar umbral
        </button>

        {error && <p className="error">{error}</p>}

        <footer className="modal__pie">
          {procesoId !== null && filas.length > 0 && (
            <button className="boton boton--fantasma" onClick={() => setFilas([])}>
              Volver a la regla global
            </button>
          )}
          <button className="boton" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </div>
    </div>
  );
}
