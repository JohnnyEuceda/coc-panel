import { useState } from 'react';
import { useFiltros } from '../../shared/hooks/useFiltros';
import { exportar } from '../../shared/lib/exportar';
import { BotonExportar } from '../../shared/ui/BotonExportar';
import { BotonQuitarFiltros, EncabezadoOrden } from '../../shared/ui/Filtros';
import { useCarga } from '../../shared/hooks/useCarga';
import { coincide } from '../../shared/lib/texto';
import { EtiquetaEstado, InsigniaProceso, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { useSesion } from '../acceso/sesion';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import {
  IconoAgregar,
  IconoAjustes,
  IconoBorrar,
  IconoEditar,
  IconoOcultar,
  IconoUnidades,
  IconoVer,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { GestorCatalogo } from '../../shared/ui/GestorCatalogo';
import { apiTiposUnidad } from '../../shared/api/catalogoSimple';
import { apiEmpresas } from '../empresas/api';
import type { Proceso } from '../procesos/tipos';
import { ACCESO_GPS_VACIO, apiUnidades, type AccesoGps, type DatosUnidad, type Unidad } from './api';

/** Unidades: placa, registro interno (opcional), tipo, empresa y proceso. */
export function VistaUnidades({ procesos }: { procesos: Proceso[] }) {
  const { puede } = useSesion();
  const { datos, error, recargar } = useCarga(() => apiUnidades.listar());
  const cargaTipos = useCarga(() => apiTiposUnidad.listar());
  const tipos = cargaTipos.datos ?? [];
  const [gestionarTipos, setGestionarTipos] = useState(false);
  const empresas = useCarga(() => apiEmpresas.listar()).datos ?? [];
  const [edicion, setEdicion] = useState<{ id: number | null; d: DatosUnidad } | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const f = useFiltros({ busqueda: '', procesoId: '', tipoId: '', empresaId: '', estado: 'todos' });

  // Los filtros se acumulan: cada uno restringe más la lista.
  const filtradas = (datos ?? []).filter(
    (u) =>
      (!f.filtros.procesoId || u.proceso.id === Number(f.filtros.procesoId)) &&
      (!f.filtros.tipoId || u.tipo.id === Number(f.filtros.tipoId)) &&
      (!f.filtros.empresaId || u.empresa.id === Number(f.filtros.empresaId)) &&
      (f.filtros.estado === 'todos' || u.activo === (f.filtros.estado === 'activos')) &&
      coincide(f.filtros.busqueda, u.placa, u.registro),
  );
  const lista = f.ordenar(filtradas, (u) => u.placa);

  const [verContrasena, setVerContrasena] = useState(false);

  const abrir = async (u?: Unidad) => {
    setErrorForm(null);
    setVerContrasena(false);
    let gps = ACCESO_GPS_VACIO;
    if (u && puede('unidades.acceso_gps')) {
      try {
        gps = await apiUnidades.accesoGps(u.id);
      } catch (e) {
        setErrorForm(`No se pudo cargar el acceso GPS: ${(e as Error).message}`);
      }
    }
    setEdicion({
      id: u?.id ?? null,
      d: {
        placa: u?.placa ?? '',
        registro: u?.registro ?? '',
        tipoUnidadId: u?.tipo.id ?? 0,
        empresaId: u?.empresa.id ?? 0,
        procesoId: u?.proceso.id ?? 0,
        activo: u?.activo ?? true,
        gps,
      },
    });
  };

  const cambiarGps = (cambio: Partial<AccesoGps>) =>
    setEdicion((x) => (x ? { ...x, d: { ...x.d, gps: { ...x.d.gps, ...cambio } } } : x));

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
        <div className="tarjeta__acciones">
          <BotonExportar
            deshabilitado={lista.length === 0}
            onExportar={(formato) =>
              exportar(formato, {
                titulo: 'Unidades',
                nombreArchivo: 'unidades',
                detalle: f.activos > 0 ? `${f.activos} filtros aplicados` : 'Sin filtros',
                filas: lista,
                // Nunca se exportan credenciales GPS.
                columnas: [
                  { titulo: 'Placa', valor: (u) => u.placa, ancho: 14 },
                  { titulo: 'Registro interno', valor: (u) => u.registro, ancho: 14 },
                  { titulo: 'Tipo', valor: (u) => u.tipo.nombre, ancho: 28 },
                  { titulo: 'Empresa', valor: (u) => u.empresa.nombre, ancho: 28 },
                  { titulo: 'Proceso', valor: (u) => u.proceso.nombre, ancho: 26 },
                  { titulo: 'Estado', valor: (u) => (u.activo ? 'Activo' : 'Inactivo'), ancho: 10 },
                ],
              })
            }
          />
          <button className="boton" onClick={() => abrir()}>
            <IconoAgregar size={TAM_ICONO} /> Nueva unidad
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
            placeholder="Placa o registro (ej. 1028)"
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
          <span>Tipo de unidad</span>
          <select value={f.filtros.tipoId} onChange={(e) => f.cambiar({ tipoId: e.target.value })}>
            <option value="">Todos</option>
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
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
          </select>
        </label>
        <BotonQuitarFiltros activos={f.activos} onQuitar={f.quitarTodos} />
      </div>
      <p className="contadores">{datos && `${lista.length} de ${datos.length} unidades`}</p>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <EncabezadoOrden etiqueta="Placa" direccion={f.direccion} onAlternar={f.alternarOrden} />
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
                  {puede('catalogos.borrar') && <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(u)} />}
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
            <div className="campo">
              <span>Tipo *</span>
              <div className="con-boton">
                <select value={edicion.d.tipoUnidadId || ''} onChange={(e) => cambiar({ tipoUnidadId: Number(e.target.value) })}>
                  <option value="">Selecciona…</option>
                  {tipos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
                <BotonIcono icono={IconoAjustes} etiqueta="Administrar tipos de unidad" onClick={() => setGestionarTipos(true)} />
              </div>
            </div>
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

          {puede('unidades.acceso_gps') && (
          <fieldset className="grupo-campos">
            <legend>Acceso a plataforma GPS (opcional)</legend>
            <div className="rejilla">
              <label className="campo">
                <span>Plataforma</span>
                <input
                  maxLength={80}
                  value={edicion.d.gps.plataforma}
                  onChange={(e) => cambiarGps({ plataforma: e.target.value })}
                  placeholder="Wialon, TrackSolid, Detektor…"
                />
              </label>
              <label className="campo">
                <span>Usuario</span>
                <input
                  maxLength={120}
                  autoComplete="off"
                  value={edicion.d.gps.usuario}
                  onChange={(e) => cambiarGps({ usuario: e.target.value })}
                />
              </label>
              <div className="campo">
                <span>Contraseña</span>
                <div className="con-boton">
                  <input
                    className="entrada-flexible"
                    type={verContrasena ? 'text' : 'password'}
                    maxLength={200}
                    autoComplete="new-password"
                    value={edicion.d.gps.contrasena}
                    onChange={(e) => cambiarGps({ contrasena: e.target.value })}
                  />
                  <BotonIcono
                    icono={verContrasena ? IconoOcultar : IconoVer}
                    etiqueta={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setVerContrasena(!verContrasena)}
                  />
                </div>
              </div>
            </div>
            <p className="nota">La contraseña se guarda cifrada y no se muestra en la tabla de unidades.</p>
          </fieldset>
          )}
          {errorForm && <p className="error">{errorForm}</p>}
        </Modal>
      )}

      {gestionarTipos && (
        <GestorCatalogo
          titulo="Tipos de unidad"
          elementos={tipos}
          api={apiTiposUnidad}
          onCambio={cargaTipos.recargar}
          onCerrar={() => setGestionarTipos(false)}
        />
      )}
    </section>
  );
}
