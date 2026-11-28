import { useMemo, useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { formatearFechaHora } from '../../shared/lib/formato';
import { coincide } from '../../shared/lib/texto';
import { EtiquetaEstado, InsigniaProceso } from '../../shared/ui/Estado';
import { apiEmpresas } from '../empresas/api';
import type { Proceso } from '../procesos/tipos';
import { apiMotoristas, type Motorista } from './api';
import { FormularioMotorista } from './FormularioMotorista';

type FiltroEstado = 'todos' | 'activos' | 'inactivos' | 'lista-negra';

/** Pestaña Motoristas: alta, edición, estado y lista negra. */
export function VistaMotoristas({ procesos }: { procesos: Proceso[] }) {
  const { datos, error, recargar } = useCarga(() => apiMotoristas.listar());
  const empresas = useCarga(() => apiEmpresas.listar()).datos ?? [];
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<FiltroEstado>('todos');
  const [editando, setEditando] = useState<Motorista | 'nuevo' | null>(null);

  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);

  const lista = (datos ?? []).filter((m) => {
    if (estado === 'activos' && (!m.activo || m.bloqueo)) return false;
    if (estado === 'inactivos' && m.activo) return false;
    if (estado === 'lista-negra' && !m.bloqueo) return false;
    return coincide(busqueda, m.nombreCompleto, m.dni, m.telefono, m.empresa.nombre);
  });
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
        <h2>👤 Motoristas</h2>
        <button className="boton" onClick={() => setEditando('nuevo')}>
          ➕ Nuevo motorista
        </button>
      </div>

      <div className="filtros filtros--compactos">
        <label className="campo">
          <span>Buscar</span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Nombre, DNI, teléfono o empresa"
          />
        </label>
        <label className="campo">
          <span>Estado</span>
          <select value={estado} onChange={(e) => setEstado(e.target.value as FiltroEstado)}>
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
            <option value="lista-negra">Lista negra ({enListaNegra})</option>
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Nombre</th>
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
                      🚫 Lista negra
                    </span>
                  ) : (
                    <EtiquetaEstado activo={m.activo} />
                  )}
                  {m.bloqueo && <small className="sub">{m.bloqueo.motivo}</small>}
                </td>
                <td className="acciones">
                  <button className="boton boton--fantasma" onClick={() => setEditando(m)} title="Editar">
                    ✎
                  </button>
                  {m.bloqueo ? (
                    <button className="boton boton--fantasma" onClick={() => quitarDeListaNegra(m)} title="Quitar de lista negra">
                      ✅ Quitar
                    </button>
                  ) : (
                    <button className="boton boton--fantasma" onClick={() => ponerEnListaNegra(m)} title="Poner en lista negra">
                      🚫
                    </button>
                  )}
                  <button className="boton boton--fantasma" onClick={() => eliminar(m)} title="Borrar">
                    🗑
                  </button>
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
