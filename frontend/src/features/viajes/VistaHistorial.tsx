import { Fragment, useEffect, useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { exportar, type FormatoExportacion } from '../../shared/lib/exportar';
import { BotonExportar } from '../../shared/ui/BotonExportar';
import { formatearFechaHora, formatearMinutos } from '../../shared/lib/formato';
import { compararTexto } from '../../shared/lib/texto';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { InsigniaProceso } from '../../shared/ui/Estado';
import {
  IconoAnterior,
  IconoBorrar,
  IconoComentario,
  IconoContraer,
  IconoDetenido,
  IconoEditar,
  IconoExpandir,
  IconoLimpiar,
  IconoSiguiente,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { apiEmpresas } from '../empresas/api';
import { useSesion } from '../acceso/sesion';
import { apiUsuarios } from '../usuarios/api';
import { apiMotoristas } from '../motoristas/api';
import type { Proceso } from '../procesos/tipos';
import { apiViajes } from './api';
import { DetalleViaje } from './DetalleViaje';
import { FormularioViaje } from './FormularioViaje';
import type { FiltroHistorial, Viaje } from './tipos';

const LIMITE = 50;
/** Máximo que la API entrega por página; la exportación recorre todas. */
const LIMITE_EXPORTACION = 200;
const COLUMNAS = 9;

const FILTRO_VACIO: FiltroHistorial = {
  procesoId: '',
  motoristaId: '',
  empresaId: '',
  unidad: '',
  salidaDesde: '',
  llegadaHasta: '',
  detenciones: 'todas',
  operadorId: '',
};

interface Props {
  procesos: Proceso[];
  /** Se llama al editar o borrar (para refrescar el resumen). */
  onCambio: () => void;
}

/**
 * Historial de viajes finalizados con filtros, edición y borrado. Al tocar un
 * viaje se despliega en modo lectura con sus comentarios.
 */
export function VistaHistorial({ procesos, onCambio }: Props) {
  const [filtro, setFiltro] = useState<FiltroHistorial>(FILTRO_VACIO);
  const [filtroAplicado, setFiltroAplicado] = useState<FiltroHistorial>(FILTRO_VACIO);
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<number | null>(null);
  const [abierto, setAbierto] = useState<number | null>(null);

  // Aplica los filtros con una pequeña espera (no consulta en cada tecla).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFiltroAplicado(filtro);
      setPagina(1);
    }, 350);
    return () => window.clearTimeout(t);
  }, [filtro]);

  const { datos, error, cargando, recargar } = useCarga(
    () => apiViajes.historial(filtroAplicado, pagina, LIMITE),
    JSON.stringify([filtroAplicado, pagina]),
  );
  const motoristas = useCarga(() => apiMotoristas.listar()).datos ?? [];
  const empresas = useCarga(() => apiEmpresas.listar()).datos ?? [];
  const operadores = useCarga(() => apiUsuarios.operadores()).datos ?? [];
  const { usuario, puede } = useSesion();

  const cambiar = (cambio: Partial<FiltroHistorial>) => setFiltro((f) => ({ ...f, ...cambio }));
  const totalPaginas = datos ? Math.max(1, Math.ceil(datos.total / LIMITE)) : 1;

  /** Exporta TODOS los viajes que cumplen los filtros (no solo la página visible). */
  const exportarHistorial = async (formato: FormatoExportacion) => {
    const todos: Viaje[] = [];
    for (let p = 1; ; p++) {
      const pagina = await apiViajes.historial(filtroAplicado, p, LIMITE_EXPORTACION);
      todos.push(...pagina.viajes);
      if (todos.length >= pagina.total || pagina.viajes.length === 0) break;
    }
    const activos = (Object.keys(FILTRO_VACIO) as (keyof FiltroHistorial)[]).filter(
      (k) => filtroAplicado[k] !== FILTRO_VACIO[k],
    ).length;
    const minutos = (v: Viaje) =>
      v.llegadaEn ? Math.round((Date.parse(v.llegadaEn) - Date.parse(v.salidaEn)) / 60_000) : null;

    await exportar(formato, {
      titulo: 'Historial de viajes finalizados',
      nombreArchivo: 'historial_viajes',
      detalle: activos > 0 ? `${activos} filtros aplicados` : 'Sin filtros',
      filas: todos,
      columnas: [
        { titulo: '#', valor: (v) => v.id, ancho: 7 },
        { titulo: 'Proceso', valor: (v) => v.proceso.nombre, ancho: 22 },
        { titulo: 'Unidad', valor: (v) => v.unidad.placa, ancho: 12 },
        { titulo: 'Reg', valor: (v) => v.unidad.registro, ancho: 8 },
        { titulo: 'Empresa', valor: (v) => v.empresa.nombre, ancho: 24 },
        { titulo: 'Motorista', valor: (v) => v.motorista.nombre, ancho: 28 },
        { titulo: 'Origen', valor: (v) => v.origen.nombre, ancho: 26 },
        { titulo: 'Destino', valor: (v) => v.destino.nombre, ancho: 26 },
        { titulo: 'Salida', valor: (v) => formatearFechaHora(v.salidaEn), ancho: 17 },
        { titulo: 'Llegada', valor: (v) => formatearFechaHora(v.llegadaEn), ancho: 17 },
        { titulo: 'Duración (min)', valor: minutos, ancho: 12 },
        { titulo: 'Detenciones', valor: (v) => v.detenciones.cantidad, ancho: 11 },
        { titulo: 'Min. detenido', valor: (v) => v.detenciones.minutos, ancho: 12 },
        { titulo: 'Comentarios', valor: (v) => v.comentarios, ancho: 11 },
        { titulo: 'Observaciones', valor: (v) => v.observaciones, ancho: 34 },
        { titulo: 'Comentario final', valor: (v) => v.observacionFinal, ancho: 34 },
      ],
    });
  };

  const eliminar = async (v: Viaje) => {
    if (!window.confirm(`¿Borrar el viaje #${v.id} (${v.unidad.placa}) con sus detenciones y comentarios? No se puede deshacer.`)) return;
    try {
      await apiViajes.eliminar(v.id);
      await recargar();
      onCambio();
    } catch (e) {
      window.alert((e as Error).message);
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Viajes finalizados</h2>
        <div className="tarjeta__acciones">
          <span className="contadores">
            {datos ? `${datos.total} viajes` : ''}
            {cargando && ' · buscando…'}
          </span>
          <BotonExportar deshabilitado={!datos || datos.total === 0} onExportar={exportarHistorial} />
        </div>
      </div>

      <div className="filtros">
        <label className="campo">
          <span>Proceso</span>
          <select value={filtro.procesoId} onChange={(e) => cambiar({ procesoId: e.target.value })}>
            <option value="">Todos</option>
            {[...procesos]
              .sort((a, b) => compararTexto(a.nombre, b.nombre))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
          </select>
        </label>
        <label className="campo">
          <span>Motorista</span>
          <select value={filtro.motoristaId} onChange={(e) => cambiar({ motoristaId: e.target.value })}>
            <option value="">Todos</option>
            {motoristas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombreCompleto}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Empresa</span>
          <select value={filtro.empresaId} onChange={(e) => cambiar({ empresaId: e.target.value })}>
            <option value="">Todas</option>
            {empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Unidad (placa o reg)</span>
          <input type="search" value={filtro.unidad} onChange={(e) => cambiar({ unidad: e.target.value })} placeholder="ej. 1028" />
        </label>
        <label className="campo">
          <span>Monitoreado por</span>
          <select value={filtro.operadorId} onChange={(e) => cambiar({ operadorId: e.target.value })}>
            <option value="">Cualquiera</option>
            <option value={usuario.id}>Yo ({usuario.nombreCompleto})</option>
            {operadores
              .filter((o) => o.id !== usuario.id)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombreCompleto}
                  {o.activo ? '' : ' (inactivo)'}
                </option>
              ))}
          </select>
        </label>
        <label className="campo">
          <span>Detenciones</span>
          <select
            value={filtro.detenciones}
            onChange={(e) => cambiar({ detenciones: e.target.value as FiltroHistorial['detenciones'] })}
          >
            <option value="todas">Todas</option>
            <option value="con">Con detenciones</option>
            <option value="sin">Sin detenciones</option>
          </select>
        </label>
        <label className="campo">
          <span>Salida desde</span>
          <input type="date" value={filtro.salidaDesde} onChange={(e) => cambiar({ salidaDesde: e.target.value })} />
        </label>
        <label className="campo">
          <span>Llegada hasta</span>
          <input type="date" value={filtro.llegadaHasta} onChange={(e) => cambiar({ llegadaHasta: e.target.value })} />
        </label>
        <div className="filtros__acciones">
          <button className="boton boton--fantasma" onClick={() => setFiltro(FILTRO_VACIO)}>
            <IconoLimpiar size={TAM_ICONO} /> Limpiar filtros
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {datos && datos.viajes.length === 0 && <p className="vacio">No hay viajes finalizados con esos filtros.</p>}

      {datos && datos.viajes.length > 0 && (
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
                <th>Llegada</th>
                <th>Detenciones</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {datos.viajes.map((v) => {
                const estaAbierto = abierto === v.id;
                return (
                  <Fragment key={v.id}>
                    <tr
                      className={`fila--clic ${estaAbierto ? 'fila--abierta' : ''}`}
                      onClick={() => setAbierto(estaAbierto ? null : v.id)}
                      aria-expanded={estaAbierto}
                      title="Clic para ver el detalle y los comentarios"
                    >
                      <td className="mono sub">{v.id}</td>
                      <td>
                        <InsigniaProceso nombre={v.proceso.nombre} color={v.proceso.color} />
                      </td>
                      <td>
                        <strong>{v.unidad.placa}</strong>
                        <small className="sub">
                          {v.unidad.registro ? `Reg ${v.unidad.registro} · ` : ''}
                          {v.empresa.nombre}
                        </small>
                      </td>
                      <td>{v.motorista.nombre}</td>
                      <td>
                        {v.origen.nombre} → {v.destino.nombre}
                      </td>
                      <td className="nowrap">{formatearFechaHora(v.salidaEn)}</td>
                      <td className="nowrap">{formatearFechaHora(v.llegadaEn)}</td>
                      <td className="nowrap">
                        {v.detenciones.cantidad > 0 ? (
                          <span className="texto-aviso con-icono">
                            <IconoDetenido size={14} /> {v.detenciones.cantidad} · {formatearMinutos(v.detenciones.minutos)}
                          </span>
                        ) : (
                          <span className="sub">—</span>
                        )}
                      </td>
                      <td className="acciones" onClick={(e) => e.stopPropagation()}>
                        {v.comentarios > 0 && (
                          <span className="indicador" title={`${v.comentarios} comentarios`}>
                            <IconoComentario size={14} /> {v.comentarios}
                          </span>
                        )}
                        {puede('viajes.editar_finalizados') && (
                          <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => setEditando(v.id)} />
                        )}
                        {puede('viajes.borrar') && (
                          <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(v)} />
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
                          <DetalleViaje viaje={v} onComentarioAgregado={() => void recargar()} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {datos && datos.total > LIMITE && (
        <div className="paginacion">
          <button className="boton boton--fantasma" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
            <IconoAnterior size={TAM_ICONO} /> Anterior
          </button>
          <span>
            Página {pagina} de {totalPaginas}
          </span>
          <button className="boton boton--fantasma" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>
            Siguiente <IconoSiguiente size={TAM_ICONO} />
          </button>
        </div>
      )}

      {editando !== null && (
        <FormularioViaje
          procesos={procesos}
          viajeId={editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            void recargar();
            onCambio();
          }}
        />
      )}
    </section>
  );
}
