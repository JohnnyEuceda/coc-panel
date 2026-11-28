import { useMemo, useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { EtiquetaEstado, InsigniaProceso, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoAgregar, IconoBorrar, IconoEditar, IconoEmpresas, TAM_ICONO } from '../../shared/ui/iconos';
import type { Proceso } from '../procesos/tipos';
import { apiEmpresas, type DatosEmpresa, type Empresa } from './api';

/** Empresas de transporte y los procesos a los que dan transporte. */
export function VistaEmpresas({ procesos }: { procesos: Proceso[] }) {
  const { datos, error, recargar } = useCarga(() => apiEmpresas.listar());
  const [edicion, setEdicion] = useState<{ id: number | null; d: DatosEmpresa } | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);

  const abrir = (e?: Empresa) => {
    setErrorForm(null);
    setEdicion({
      id: e?.id ?? null,
      d: { nombre: e?.nombre ?? '', activo: e?.activo ?? true, procesoIds: e?.procesoIds ?? [] },
    });
  };

  const guardar = async () => {
    if (!edicion) return;
    try {
      if (edicion.id === null) await apiEmpresas.crear(edicion.d);
      else await apiEmpresas.actualizar(edicion.id, edicion.d);
      setEdicion(null);
      await recargar();
    } catch (e) {
      setErrorForm((e as Error).message);
    }
  };

  const eliminar = async (e: Empresa) => {
    if (!window.confirm(`¿Borrar la empresa "${e.nombre}"? Si tiene unidades o motoristas, mejor desactívala.`)) return;
    try {
      await apiEmpresas.eliminar(e.id);
      await recargar();
    } catch (err) {
      window.alert((err as Error).message);
    }
  };

  const alternar = (id: number) =>
    setEdicion((x) =>
      x
        ? {
            ...x,
            d: {
              ...x.d,
              procesoIds: x.d.procesoIds.includes(id) ? x.d.procesoIds.filter((p) => p !== id) : [...x.d.procesoIds, id],
            },
          }
        : x,
    );

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Empresas de transporte</h2>
        <button className="boton" onClick={() => abrir()}>
          <IconoAgregar size={TAM_ICONO} /> Nueva empresa
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Procesos a los que da transporte</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {(datos ?? []).map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.nombre}</strong>
                </td>
                <td>
                  <div className="insignias">
                    {e.procesoIds.map((id) => {
                      const p = porId.get(id);
                      return p ? <InsigniaProceso key={id} nombre={p.nombre} color={p.color} /> : null;
                    })}
                  </div>
                </td>
                <td>
                  <EtiquetaEstado activo={e.activo} />
                </td>
                <td className="acciones">
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(e)} />
                  <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(e)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edicion && (
        <Modal
          titulo={edicion.id === null ? 'Nueva empresa' : 'Editar empresa'}
          icono={IconoEmpresas}
          onCerrar={() => setEdicion(null)}
          ancho={620}
          pie={
            <>
              <button className="boton boton--fantasma" onClick={() => setEdicion(null)}>
                Cancelar
              </button>
              <button className="boton" onClick={guardar}>
                Guardar
              </button>
            </>
          }
        >
          <label className="campo">
            <span>Nombre *</span>
            <input
              maxLength={120}
              value={edicion.d.nombre}
              onChange={(e) => setEdicion({ ...edicion, d: { ...edicion.d, nombre: e.target.value } })}
              autoFocus
            />
          </label>
          <fieldset className="campo grupo-casillas">
            <legend>Procesos a los que da transporte * (al menos uno)</legend>
            {procesos
              .filter((p) => p.activo || edicion.d.procesoIds.includes(p.id))
              .map((p) => (
                <label key={p.id} className="casilla">
                  <input type="checkbox" checked={edicion.d.procesoIds.includes(p.id)} onChange={() => alternar(p.id)} />
                  <span className="chip__punto" style={{ background: p.color }} />
                  {p.nombre}
                </label>
              ))}
          </fieldset>
          <InterruptorActivo
            activo={edicion.d.activo}
            onCambiar={(activo) => setEdicion({ ...edicion, d: { ...edicion.d, activo } })}
          />
          {errorForm && <p className="error">{errorForm}</p>}
        </Modal>
      )}
    </section>
  );
}
