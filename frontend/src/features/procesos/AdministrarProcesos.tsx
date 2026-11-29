import { useState } from 'react';
import { EtiquetaEstado, InsigniaProceso, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoAgregar, IconoBorrar, IconoEditar, TAM_ICONO } from '../../shared/ui/iconos';
import { SelectorColor } from '../../shared/ui/SelectorColor';
import { apiProcesos } from './api';
import type { DatosProceso, Proceso } from './tipos';

interface Props {
  procesos: Proceso[];
  onCambio: () => void;
}

type Edicion = { id: number | null; datos: DatosProceso };

/** Configuración de procesos: nombre, color (paleta / hex / rueda) y estado. */
export function AdministrarProcesos({ procesos, onCambio }: Props) {
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const abrir = (p?: Proceso) => {
    setError(null);
    setEdicion(
      p
        ? { id: p.id, datos: { nombre: p.nombre, color: p.color, activo: p.activo } }
        : { id: null, datos: { nombre: '', color: '#2563eb', activo: true } },
    );
  };

  const cambiar = (cambio: Partial<DatosProceso>) =>
    setEdicion((e) => (e ? { ...e, datos: { ...e.datos, ...cambio } } : e));

  const guardar = async () => {
    if (!edicion) return;
    setGuardando(true);
    setError(null);
    try {
      if (edicion.id === null) await apiProcesos.crear(edicion.datos);
      else await apiProcesos.actualizar(edicion.id, edicion.datos);
      setEdicion(null);
      onCambio();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (p: Proceso) => {
    if (!window.confirm(`¿Borrar el proceso "${p.nombre}"? Solo se puede si no tiene viajes ni unidades.`)) return;
    try {
      await apiProcesos.eliminar(p.id);
      onCambio();
    } catch (e) {
      window.alert((e as Error).message);
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <div>
          <h2>Procesos</h2>
          <p className="nota">Personaliza el nombre y el color. Un proceso inactivo deja de aparecer en el panel.</p>
        </div>
        <button className="boton" onClick={() => abrir()}>
          <IconoAgregar size={TAM_ICONO} /> Nuevo proceso
        </button>
      </div>

      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Proceso</th>
              <th>Color</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {procesos.map((p) => (
              <tr key={p.id}>
                <td>
                  <InsigniaProceso nombre={p.nombre} color={p.color} tenue={!p.activo} />
                </td>
                <td className="mono">{p.color}</td>
                <td>
                  <EtiquetaEstado activo={p.activo} />
                </td>
                <td className="acciones">
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(p)} />
                  <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(p)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edicion && (
        <Modal
          titulo={edicion.id === null ? 'Nuevo proceso' : 'Editar proceso'}
          onCerrar={() => setEdicion(null)}
          ancho={620}
          pie={
            <>
              <button className="boton boton--fantasma" onClick={() => setEdicion(null)}>
                Cancelar
              </button>
              <button className="boton" onClick={guardar} disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </>
          }
        >
          <label className="campo">
            <span>Nombre</span>
            <input
              type="text"
              maxLength={100}
              value={edicion.datos.nombre}
              onChange={(e) => cambiar({ nombre: e.target.value })}
              autoFocus
            />
          </label>
          <div className="campo">
            <span>Color</span>
            <SelectorColor valor={edicion.datos.color} onCambiar={(color) => cambiar({ color })} />
          </div>
          <InterruptorActivo activo={edicion.datos.activo} onCambiar={(activo) => cambiar({ activo })} />
          {error && <p className="error">{error}</p>}
        </Modal>
      )}
    </section>
  );
}
