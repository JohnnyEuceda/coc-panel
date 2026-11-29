import { useMemo, useState } from 'react';
import { useFiltros } from '../../shared/hooks/useFiltros';
import { exportar } from '../../shared/lib/exportar';
import { BotonExportar } from '../../shared/ui/BotonExportar';
import { BotonQuitarFiltros, EncabezadoOrden } from '../../shared/ui/Filtros';
import { useCarga } from '../../shared/hooks/useCarga';
import { formatearFechaHora } from '../../shared/lib/formato';
import { coincide } from '../../shared/lib/texto';
import { EtiquetaEstado, InsigniaProceso } from '../../shared/ui/Estado';
import { useSesion } from '../acceso/sesion';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import {
  IconoAgregar,
  IconoBorrar,
  IconoEditar,
  IconoListaNegra,
  IconoQuitarBloqueo,
  IconoComentario,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { apiEmpresas } from '../empresas/api';
import type { Proceso } from '../procesos/tipos';
import { apiMotoristas, type Motorista } from './api';
import { FormularioMotorista } from './FormularioMotorista';

type FiltroEstado = 'todos' | 'activos' | 'inactivos' | 'lista-negra';

/** Pestaña Motoristas: alta, edición, estado y lista negra. */
export function VistaMotoristas({ procesos }: { procesos: Proceso[] }) {
  const { puede } = useSesion();
  const { datos, error, recargar } = useCarga(() => apiMotoristas.listar());
  const empresas = useCarga(() => apiEmpresas.listar()).datos ?? [];
  const [editando, setEditando] = useState<Motorista | 'nuevo' | null>(null);
  const f = useFiltros({ busqueda: '', empresaId: '', procesoId: '', estado: 'todos' });

  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);

  // Los filtros se acumulan: cada uno restringe más la lista.
  const filtrados = (datos ?? []).filter((m) => {
    const estado = f.filtros.estado as FiltroEstado;
    if (estado === 'activos' && (!m.activo || m.bloqueo)) return false;
    if (estado === 'inactivos' && m.activo) return false;
    if (estado === 'lista-negra' && !m.bloqueo) return false;
    if (f.filtros.empresaId && m.empresa.id !== Number(f.filtros.empresaId)) return false;
    if (f.filtros.procesoId && !m.procesoIds.includes(Number(f.filtros.procesoId))) return false;
    return coincide(f.filtros.busqueda, m.nombreCompleto, m.dni, m.telefono, m.empresa.nombre, m.comentarios ?? '');
  });
  const lista = f.ordenar(filtrados, (m) => m.nombreCompleto);
  const enListaNegra = (datos ?? []).filter((m) => m.bloqueo).length;

  const accion = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await recargar();
    } catch (e) {
      window.alert((e as Error).message);
    }
  };

  const ponerEnListaNegra = (m: Motorista) => {
    const motivo = window.prompt(`Motivo para poner a ${m.nombreCompleto} en LISTA NEGRA:`);
    if (motivo?.trim()) void accion(() => apiMotoristas.ponerEnListaNegra(m.id, motivo));
  };

  const quitarDeListaNegra = (m: Motorista) => {
    const nota = window.prompt(`¿Quitar a ${m.nombreCompleto} de la lista negra? Nota (opcional):`);
    if (nota !== null) void accion(() => apiMotoristas.quitarDeListaNegra(m.id, nota.trim() || null));
  };

  const eliminar = (m: Motorista) => {
    if (window.confirm(`¿Borrar a ${m.nombreCompleto}? Si tiene viajes, mejor márcalo como inactivo.`)) {
      void accion(() => apiMotoristas.eliminar(m.id));
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Registro de motoristas</h2>
        <div className="tarjeta__acciones">
          <BotonExportar
            deshabilitado={lista.length === 0}
            onExportar={(formato) =>
              exportar(formato, {
                titulo: 'Motoristas',
                nombreArchivo: 'motoristas',
                detalle: f.activos > 0 ? `${f.activos} filtros aplicados` : 'Sin filtros',
                filas: lista,
                columnas: [
                  { titulo: 'Nombre', valor: (m) => m.nombreCompleto, ancho: 32 },
                  { titulo: 'DNI', valor: (m) => m.dni, ancho: 18 },
                  { titulo: 'Teléfono', valor: (m) => m.telefono, ancho: 14 },
                  { titulo: 'Comentarios', valor: (m) => m.comentarios ?? '', ancho: 40 },
                  { titulo: 'Empresa', valor: (m) => m.empresa.nombre, ancho: 26 },
                  {
                    titulo: 'Procesos',
                    valor: (m) => m.procesoIds.map((id) => porId.get(id)?.nombre ?? id).join(', '),
                    ancho: 40,
                  },
                  { titulo: 'Estado', valor: (m) => (m.bloqueo ? 'Lista negra' : m.activo ? 'Activo' : 'Inactivo'), ancho: 12 },
                  { titulo: 'Motivo lista negra', valor: (m) => m.bloqueo?.motivo, ancho: 36 },
                ],
              })
            }
          />
          <button className="boton" onClick={() => setEditando('nuevo')}>
            <IconoAgregar size={TAM_ICONO} /> Nuevo motorista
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
            placeholder="Nombre, DNI o teléfono"
          />
        </label>
        <label className="campo">
          <span>Empresa</span>
          <select value={f.filtros.empresaId} onChange={(e) => f.cambiar({ empresaId: e.target.value })}>
            <option value="">Todas</option>
            {empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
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
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
            <option value="lista-negra">Lista negra ({enListaNegra})</option>
          </select>
        </label>
        <BotonQuitarFiltros activos={f.activos} onQuitar={f.quitarTodos} />
      </div>
      <p className="contadores">{datos && `${lista.length} de ${datos.length} motoristas`}</p>

      {error && <p className="error">{error}</p>}

      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <EncabezadoOrden etiqueta="Nombre" direccion={f.direccion} onAlternar={f.alternarOrden} />
              <th>DNI</th>
              <th>Teléfono</th>
              <th>Empresa</th>
              <th>Procesos</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {lista.map((m) => (
              <tr key={m.id} className={m.bloqueo ? 'fila--lista-negra' : ''}>
                <td>
                  <strong>{m.nombreCompleto}</strong>
                  {m.comentarios && (
                    <small className="sub" title={m.comentarios}>
                      <IconoComentario size={12} /> {m.comentarios.length > 60 ? `…` : m.comentarios}
                    </small>
                  )}
                </td>
                <td className="mono">{m.dni}</td>
                <td className="nowrap">{m.telefono}</td>
                <td>{m.empresa.nombre}</td>
                <td>
                  <div className="insignias">
                    {m.procesoIds.map((id) => {
                      const p = porId.get(id);
                      return p ? <InsigniaProceso key={id} nombre={p.nombre} color={p.color} /> : null;
                    })}
                  </div>
                </td>
                <td>
                  {m.bloqueo ? (
                    <span className="estado estado--lista-negra" title={`${m.bloqueo.motivo} · desde ${formatearFechaHora(m.bloqueo.bloqueadoEn)}`}>
                      <IconoListaNegra size={12} strokeWidth={2} /> Lista negra
                    </span>
                  ) : (
                    <EtiquetaEstado activo={m.activo} />
                  )}
                  {m.bloqueo && <small className="sub">{m.bloqueo.motivo}</small>}
                </td>
                <td className="acciones">
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => setEditando(m)} />
                  {m.bloqueo ? (
                    puede('motoristas.quitar_lista_negra') && <BotonIcono
                      icono={IconoQuitarBloqueo}
                      etiqueta="Quitar de lista negra"
                      onClick={() => quitarDeListaNegra(m)}
                    />
                  ) : (
                    puede('motoristas.lista_negra') && <BotonIcono
                      icono={IconoListaNegra}
                      etiqueta="Poner en lista negra"
                      peligro
                      onClick={() => ponerEnListaNegra(m)}
                    />
                  )}
                  {puede('catalogos.borrar') && <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(m)} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {datos && lista.length === 0 && <p className="vacio">No hay motoristas con esos filtros.</p>}
      </div>

      {editando && (
        <FormularioMotorista
          motorista={editando === 'nuevo' ? null : editando}
          empresas={empresas}
          procesos={procesos}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            void recargar();
          }}
        />
      )}
    </section>
  );
}
