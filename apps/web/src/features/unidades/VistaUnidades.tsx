import { useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { coincide } from '../../shared/lib/texto';
import { EtiquetaEstado, InsigniaProceso, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoAgregar, IconoBorrar, IconoEditar, IconoUnidades, TAM_ICONO } from '../../shared/ui/iconos';
import { apiEmpresas } from '../empresas/api';
import type { Proceso } from '../procesos/tipos';
import { apiUnidades, type DatosUnidad, type Unidad } from './api';

/** Unidades: placa, registro interno (opcional), tipo, empresa y proceso. */
export function VistaUnidades({ procesos }: { procesos: Proceso[] }) {
  const { datos, error, recargar } = useCarga(() => apiUnidades.listar());
  const tipos = useCarga(() => apiUnidades.tipos()).datos ?? [];
  const empresas = useCarga(() => apiEmpresas.listar()).datos ?? [];
  const [busqueda, setBusqueda] = useState('');
  const [edicion, setEdicion] = useState<{ id: number | null; d: DatosUnidad } | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const lista = (datos ?? []).filter((u) =>
    coincide(busqueda, u.placa, u.registro, u.empresa.nombre, u.proceso.nombre, u.tipo.nombre),
  );

  const abrir = (u?: Unidad) => {
    setErrorForm(null);
    setEdicion({
      id: u?.id ?? null,
      d: {
        placa: u?.placa ?? '',
        registro: u?.registro ?? '',
        tipoUnidadId: u?.tipo.id ?? 0,
        empresaId: u?.empresa.id ?? 0,
        procesoId: u?.proceso.id ?? 0,
        activo: u?.activo ?? true,
      },
    });
  };

  const cambiar = (cambio: Partial<DatosUnidad>) => setEdicion((x) => (x ? { ...x, d: { ...x.d, ...cambio } } : x));
  const empresa = empresas.find((e) => e.id === edicion?.d.empresaId);
  const procesosEmpresa = procesos.filter((p) => empresa?.procesoIds.includes(p.id));

  const guardar = async () => {
    if (!edicion) return;
    try {
      await apiUnidades.guardar(edicion.id, edicion.d);
      setEdicion(null);
      await recargar();
    } catch (e) {
      setErrorForm((e as Error).message);
    }
  };

  const eliminar = async (u: Unidad) => {
    if (!window.confirm(`¿Borrar la unidad ${u.placa}? Si tiene viajes, mejor desactívala.`)) return;
    try {
      await apiUnidades.eliminar(u.id);
      await recargar();
    } catch (e) {
      window.alert((e as Error).message);
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Unidades</h2>
        <button className="boton" onClick={() => abrir()}>
          <IconoAgregar size={TAM_ICONO} /> Nueva unidad
        </button>
      </div>
      <div className="filtros filtros--compactos">
        <label className="campo">
          <span>Buscar</span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Placa, registro, empresa, proceso…"
          />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Placa</th>
              <th>Reg. interno</th>
              <th>Tipo</th>
              <th>Empresa</th>
              <th>Proceso</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {lista.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.placa}</strong>
                </td>
                <td className="mono">{u.registro ?? '—'}</td>
                <td>{u.tipo.nombre}</td>
                <td>{u.empresa.nombre}</td>
                <td>
                  <InsigniaProceso nombre={u.proceso.nombre} color={u.proceso.color} />
                </td>
                <td>
                  <EtiquetaEstado activo={u.activo} />
                </td>
                <td className="acciones">
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(u)} />
                  <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(u)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {datos && lista.length === 0 && <p className="vacio">No hay unidades con esa búsqueda.</p>}
      </div>

      {edicion && (
        <Modal
          titulo={edicion.id === null ? 'Nueva unidad' : `Editar ${edicion.d.placa}`}
          icono={IconoUnidades}
          onCerrar={() => setEdicion(null)}
          ancho={680}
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
          <div className="rejilla">
            <label className="campo">
              <span>Placa *</span>
              <input maxLength={20} value={edicion.d.placa} onChange={(e) => cambiar({ placa: e.target.value })} autoFocus />
            </label>
            <label className="campo">
              <span>Registro interno (opcional)</span>
              <input maxLength={30} value={edicion.d.registro} onChange={(e) => cambiar({ registro: e.target.value })} />
            </label>
            <label className="campo">
              <span>Tipo *</span>
              <select value={edicion.d.tipoUnidadId || ''} onChange={(e) => cambiar({ tipoUnidadId: Number(e.target.value) })}>
                <option value="">Selecciona…</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Empresa *</span>
              <select
                value={edicion.d.empresaId || ''}
                onChange={(e) => {
                  const empresaId = Number(e.target.value);
                  const nueva = empresas.find((x) => x.id === empresaId);
                  cambiar({ empresaId, procesoId: nueva?.procesoIds.includes(edicion.d.procesoId) ? edicion.d.procesoId : 0 });
                }}
              >
                <option value="">Selecciona…</option>
                {empresas
                  .filter((x) => x.activo || x.id === edicion.d.empresaId)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nombre}
                    </option>
                  ))}
              </select>
            </label>
            <label className="campo campo--ancho">
              <span>Proceso * (de los que atiende la empresa)</span>
              <select
                value={edicion.d.procesoId || ''}
                onChange={(e) => cambiar({ procesoId: Number(e.target.value) })}
                disabled={!empresa}
              >
                <option value="">{empresa ? 'Selecciona…' : 'Elige primero la empresa'}</option>
                {procesosEmpresa.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <div className="campo--ancho">
              <InterruptorActivo activo={edicion.d.activo} onCambiar={(activo) => cambiar({ activo })} />
            </div>
          </div>
          {errorForm && <p className="error">{errorForm}</p>}
        </Modal>
      )}
    </section>
  );
}
