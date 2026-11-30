import { useMemo, useState } from 'react';
import { useFiltros } from '../../shared/hooks/useFiltros';
import { exportar } from '../../shared/lib/exportar';
import { BotonExportar } from '../../shared/ui/BotonExportar';
import { coincide } from '../../shared/lib/texto';
import { BotonQuitarFiltros, EncabezadoOrden } from '../../shared/ui/Filtros';
import { useCarga } from '../../shared/hooks/useCarga';
import { EtiquetaEstado, InsigniaProceso, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { useSesion } from '../acceso/sesion';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import {
  IconoAgregar,
  IconoBorrar,
  IconoComentario,
  IconoEditar,
  IconoEmpresas,
  IconoMotoristas,
  IconoUnidades,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import type { Proceso } from '../procesos/tipos';
import { apiEmpresas, type DatosEmpresa, type Empresa } from './api';
import { DetalleEmpresa } from './DetalleEmpresa';

/** Empresas de transporte y los procesos a los que dan transporte. */
export function VistaEmpresas({ procesos }: { procesos: Proceso[] }) {
  const { puede } = useSesion();
  const { datos, error, recargar } = useCarga(() => apiEmpresas.listar());
  const datos_ = datos;
  const [edicion, setEdicion] = useState<{ id: number | null; d: DatosEmpresa } | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);
  const f = useFiltros({ busqueda: '', procesoId: '', estado: 'todos' });
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Los filtros se acumulan: cada uno restringe más la lista.
  const filtradas = (datos ?? []).filter(
    (e) =>
      (!f.filtros.procesoId || e.procesoIds.includes(Number(f.filtros.procesoId))) &&
      (f.filtros.estado === 'todos' || e.activo === (f.filtros.estado === 'activos')) &&
      coincide(f.filtros.busqueda, e.nombre, e.comentarios),
  );
  const lista = f.ordenar(filtradas, (e) => e.nombre);

  const abrir = (e?: Empresa) => {
    setErrorForm(null);
    setEdicion({
      id: e?.id ?? null,
      d: {
        nombre: e?.nombre ?? '',
        comentarios: e?.comentarios ?? '',
        activo: e?.activo ?? true,
        procesoIds: e?.procesoIds ?? [],
      },
    });
  };

  const guardar = async () => {
    if (!edicion) return;
    const datos = { ...edicion.d, comentarios: edicion.d.comentarios?.trim() || null };
    const actual = edicion.id === null ? undefined : (datos_ ?? []).find((e) => e.id === edicion.id);
    // Desactivar la empresa desactiva a TODOS sus motoristas y unidades: se confirma antes.
    if (actual?.activo && !datos.activo && (actual.motoristasActivos > 0 || actual.unidadesActivas > 0)) {
      const ok = window.confirm(
        `Al desactivar "${actual.nombre}" quedarán INACTIVOS ${actual.motoristasActivos} motoristas y ${actual.unidadesActivas} unidades.\n\n` +
          'Si luego reactivas la empresa, tendrás que activarlos uno por uno. ¿Continuar?',
      );
      if (!ok) return;
    }
    try {
      setAviso(null);
      if (edicion.id === null) await apiEmpresas.crear(datos);
      else {
        const r = await apiEmpresas.actualizar(edicion.id, datos);
        if (r && (r.motoristas > 0 || r.unidades > 0)) {
          setAviso(`Empresa desactivada: ${r.motoristas} motoristas y ${r.unidades} unidades quedaron inactivos.`);
        }
      }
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

  const detalle = detalleId === null ? undefined : datos?.find((e) => e.id === detalleId);
  if (detalle) {
    return (
      <DetalleEmpresa
        empresa={detalle}
        procesos={procesos}
        onVolver={() => setDetalleId(null)}
        onCambio={() => void recargar()}
      />
    );
  }

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Empresas de transporte</h2>
        <div className="tarjeta__acciones">
          <BotonExportar
            deshabilitado={lista.length === 0}
            onExportar={(formato) =>
              exportar(formato, {
                titulo: 'Empresas de transporte',
                nombreArchivo: 'empresas',
                detalle: f.activos > 0 ? `${f.activos} filtros aplicados` : 'Sin filtros',
                filas: lista,
                columnas: [
                  { titulo: 'Empresa', valor: (e) => e.nombre, ancho: 32 },
                  {
                    titulo: 'Procesos',
                    valor: (e) => e.procesoIds.map((id) => porId.get(id)?.nombre ?? id).join(', '),
                    ancho: 45,
                  },
                  { titulo: 'Comentarios', valor: (e) => e.comentarios, ancho: 50 },
                  { titulo: 'Estado', valor: (e) => (e.activo ? 'Activa' : 'Inactiva'), ancho: 10 },
                ],
              })
            }
          />
          <button className="boton" onClick={() => abrir()}>
            <IconoAgregar size={TAM_ICONO} /> Nueva empresa
          </button>
        </div>
      </div>
      <div className="filtros">
        <label className="campo">
          <span>Buscar</span>
          <input
            type="search"
            value={f.filtros.busqueda}
            onChange={(e) => f.cambiar({ busqueda: e.target.value })}
            placeholder="Nombre o comentario"
          />
        </label>
        <label className="campo">
          <span>Proceso</span>
          <select value={f.filtros.procesoId} onChange={(e) => f.cambiar({ procesoId: e.target.value })}>
            <option value="">Todos</option>
            {procesos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Estado</span>
          <select value={f.filtros.estado} onChange={(e) => f.cambiar({ estado: e.target.value })}>
            <option value="todos">Todos</option>
            <option value="activos">Activas</option>
            <option value="inactivos">Inactivas</option>
          </select>
        </label>
        <BotonQuitarFiltros activos={f.activos} onQuitar={f.quitarTodos} />
      </div>
      <p className="contadores">{datos && `${lista.length} de ${datos.length} empresas`}</p>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <EncabezadoOrden etiqueta="Empresa" direccion={f.direccion} onAlternar={f.alternarOrden} />
              <th>Procesos a los que da transporte</th>
              <th>Motoristas y unidades</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {lista.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.nombre}</strong>
                  {e.comentarios && (
                    <small className="sub" title={e.comentarios}>
                      <IconoComentario size={12} />{' '}
                      {e.comentarios.length > 80 ? `${e.comentarios.slice(0, 80)}…` : e.comentarios}
                    </small>
                  )}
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
                  <button
                    className="cuadro-dependientes"
                    onClick={() => setDetalleId(e.id)}
                    title="Ver los motoristas y unidades de esta empresa"
                  >
                    <span>
                      <IconoMotoristas size={14} /> <strong>{e.motoristas}</strong>
                      {e.motoristasActivos < e.motoristas && <small> ({e.motoristasActivos} act.)</small>}
                    </span>
                    <span>
                      <IconoUnidades size={14} /> <strong>{e.unidades}</strong>
                      {e.unidadesActivas < e.unidades && <small> ({e.unidadesActivas} act.)</small>}
                    </span>
                  </button>
                </td>
                <td>
                  <EtiquetaEstado activo={e.activo} />
                </td>
                <td className="acciones">
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(e)} />
                  {puede('catalogos.borrar') && <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(e)} />}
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
          <label className="campo">
            <span>Comentarios</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={edicion.d.comentarios ?? ''}
              onChange={(e) => setEdicion({ ...edicion, d: { ...edicion.d, comentarios: e.target.value } })}
              placeholder="Notas sobre la empresa: contactos, plataformas GPS, observaciones…"
            />
          </label>
          <InterruptorActivo
            activo={edicion.d.activo}
            onCambiar={(activo) => setEdicion({ ...edicion, d: { ...edicion.d, activo } })}
          />
          {edicion.id !== null && !edicion.d.activo && (
            <p className="aviso">Al guardar, todos sus motoristas y unidades quedarán inactivos.</p>
          )}
          {errorForm && <p className="error">{errorForm}</p>}
        </Modal>
      )}
    </section>
  );
}
