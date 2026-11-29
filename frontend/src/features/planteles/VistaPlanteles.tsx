import { useMemo, useState } from 'react';
import { useFiltros } from '../../shared/hooks/useFiltros';
import { exportar } from '../../shared/lib/exportar';
import { BotonExportar } from '../../shared/ui/BotonExportar';
import { BotonQuitarFiltros, EncabezadoOrden } from '../../shared/ui/Filtros';
import { apiTiposPlantel } from '../../shared/api/catalogoSimple';
import { useCarga } from '../../shared/hooks/useCarga';
import { coincide } from '../../shared/lib/texto';
import { useSesion } from '../acceso/sesion';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { EtiquetaEstado, InterruptorActivo } from '../../shared/ui/Estado';
import { GestorCatalogo } from '../../shared/ui/GestorCatalogo';
import {
  IconoAgregar,
  IconoAjustes,
  IconoBorrar,
  IconoComentario,
  IconoEditar,
  IconoMapa,
  IconoPlanteles,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { Modal } from '../../shared/ui/Modal';
import type { Proceso } from '../procesos/tipos';
import { apiPlanteles, enlaceDelMapa, type Plantel, type Rol } from './api';

/** Formulario en texto: coordenadas como string para poder escribir libremente. */
interface Formulario {
  nombre: string;
  tipoPlantelId: number;
  latitud: string;
  longitud: string;
  enlaceMapa: string;
  comentarios: string;
  activo: boolean;
  roles: { procesoId: number; rol: Rol }[];
}

const tieneRol = (f: Formulario, procesoId: number, rol: Rol) =>
  f.roles.some((r) => r.procesoId === procesoId && r.rol === rol);

const aNumero = (texto: string): number | null => {
  const limpio = texto.trim().replace(',', '.');
  return limpio === '' ? null : Number(limpio);
};

/**
 * Planteles (orígenes y destinos): tipo, ubicación en el mapa, comentarios y,
 * por cada proceso, si es Origen y/o Destino.
 */
export function VistaPlanteles({ procesos }: { procesos: Proceso[] }) {
  const { puede } = useSesion();
  const { datos, error, recargar } = useCarga(() => apiPlanteles.listar());
  const tipos = useCarga(() => apiTiposPlantel.listar());
  const [edicion, setEdicion] = useState<{ id: number | null; f: Formulario } | null>(null);
  const [gestionarTipos, setGestionarTipos] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);
  const filtro = useFiltros({ busqueda: '', tipoId: '', procesoId: '', rol: '', estado: 'todos' });
  const fl = filtro.filtros;

  // Los filtros se acumulan. Proceso y rol se combinan: "Granel" + "Origen" = es origen en Granel.
  const filtrados = (datos ?? []).filter((p) => {
    if (fl.tipoId && p.tipo?.id !== Number(fl.tipoId)) return false;
    if (fl.estado !== 'todos' && p.activo !== (fl.estado === 'activos')) return false;
    if (fl.procesoId || fl.rol) {
      const cumple = p.roles.some(
        (r) => (!fl.procesoId || r.procesoId === Number(fl.procesoId)) && (!fl.rol || r.rol === fl.rol),
      );
      if (!cumple) return false;
    }
    return coincide(fl.busqueda, p.nombre, p.comentarios);
  });
  const lista = filtro.ordenar(filtrados, (p) => p.nombre);

  const abrir = (p?: Plantel) => {
    setErrorForm(null);
    setEdicion({
      id: p?.id ?? null,
      f: {
        nombre: p?.nombre ?? '',
        tipoPlantelId: p?.tipo?.id ?? 0,
        latitud: p?.latitud?.toString() ?? '',
        longitud: p?.longitud?.toString() ?? '',
        enlaceMapa: p?.enlaceMapa ?? '',
        comentarios: p?.comentarios ?? '',
        activo: p?.activo ?? true,
        roles: p?.roles ?? [],
      },
    });
  };

  const cambiar = (cambio: Partial<Formulario>) => setEdicion((x) => (x ? { ...x, f: { ...x.f, ...cambio } } : x));

  const alternarRol = (procesoId: number, rol: Rol) =>
    setEdicion((x) => {
      if (!x) return x;
      const roles = tieneRol(x.f, procesoId, rol)
        ? x.f.roles.filter((r) => !(r.procesoId === procesoId && r.rol === rol))
        : [...x.f.roles, { procesoId, rol }];
      return { ...x, f: { ...x.f, roles } };
    });

  const guardar = async () => {
    if (!edicion) return;
    const { f } = edicion;
    if (!f.tipoPlantelId) return setErrorForm('Elige el tipo de plantel.');
    if (f.roles.length === 0) return setErrorForm('Marca al menos una casilla de Origen o Destino.');
    const latitud = aNumero(f.latitud);
    const longitud = aNumero(f.longitud);
    if (Number.isNaN(latitud) || Number.isNaN(longitud)) return setErrorForm('Latitud y longitud deben ser números.');
    try {
      await apiPlanteles.guardar(edicion.id, {
        nombre: f.nombre,
        tipoPlantelId: f.tipoPlantelId,
        latitud,
        longitud,
        enlaceMapa: f.enlaceMapa.trim() || null,
        comentarios: f.comentarios.trim() || null,
        activo: f.activo,
        roles: f.roles,
      });
      setEdicion(null);
      await recargar();
      await tipos.recargar();
    } catch (e) {
      setErrorForm((e as Error).message);
    }
  };

  const eliminar = async (p: Plantel) => {
    if (!window.confirm(`¿Borrar "${p.nombre}"? Si tiene viajes, mejor desactívalo.`)) return;
    try {
      await apiPlanteles.eliminar(p.id);
      await recargar();
    } catch (e) {
      window.alert((e as Error).message);
    }
  };

  const mapaVistaPrevia = edicion
    ? enlaceDelMapa({
        enlaceMapa: edicion.f.enlaceMapa.trim() || null,
        latitud: aNumero(edicion.f.latitud),
        longitud: aNumero(edicion.f.longitud),
      })
    : null;

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Orígenes y destinos por proceso</h2>
        <div className="tarjeta__acciones">
          <BotonExportar
            deshabilitado={lista.length === 0}
            onExportar={(formato) => {
              const procesosCon = (p: Plantel, rol: Rol) =>
                p.roles
                  .filter((r) => r.rol === rol)
                  .map((r) => porId.get(r.procesoId)?.nombre ?? r.procesoId)
                  .join(', ');
              return exportar(formato, {
                titulo: 'Planteles (orígenes y destinos)',
                nombreArchivo: 'planteles',
                detalle: filtro.activos > 0 ? `${filtro.activos} filtros aplicados` : 'Sin filtros',
                filas: lista,
                columnas: [
                  { titulo: 'Plantel', valor: (p) => p.nombre, ancho: 32 },
                  { titulo: 'Tipo', valor: (p) => p.tipo?.nombre, ancho: 22 },
                  { titulo: 'Es origen en', valor: (p) => procesosCon(p, 'ORIGEN'), ancho: 34 },
                  { titulo: 'Es destino en', valor: (p) => procesosCon(p, 'DESTINO'), ancho: 34 },
                  { titulo: 'Latitud', valor: (p) => p.latitud, ancho: 11 },
                  { titulo: 'Longitud', valor: (p) => p.longitud, ancho: 11 },
                  { titulo: 'Mapa', valor: (p) => enlaceDelMapa(p), ancho: 40 },
                  { titulo: 'Comentarios', valor: (p) => p.comentarios, ancho: 40 },
                  { titulo: 'Estado', valor: (p) => (p.activo ? 'Activo' : 'Inactivo'), ancho: 10 },
                ],
              });
            }}
          />
          <button className="boton" onClick={() => abrir()}>
            <IconoAgregar size={TAM_ICONO} /> Nuevo plantel
          </button>
        </div>
      </div>
      <div className="filtros">
        <label className="campo">
          <span>Buscar</span>
          <input
            type="search"
            value={fl.busqueda}
            onChange={(e) => filtro.cambiar({ busqueda: e.target.value })}
            placeholder="Nombre o comentario"
          />
        </label>
        <label className="campo">
          <span>Tipo de plantel</span>
          <select value={fl.tipoId} onChange={(e) => filtro.cambiar({ tipoId: e.target.value })}>
            <option value="">Todos</option>
            {(tipos.datos ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Proceso</span>
          <select value={fl.procesoId} onChange={(e) => filtro.cambiar({ procesoId: e.target.value })}>
            <option value="">Todos</option>
            {procesos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Es origen / destino</span>
          <select value={fl.rol} onChange={(e) => filtro.cambiar({ rol: e.target.value })}>
            <option value="">Cualquiera</option>
            <option value="ORIGEN">Origen</option>
            <option value="DESTINO">Destino</option>
          </select>
        </label>
        <label className="campo">
          <span>Estado</span>
          <select value={fl.estado} onChange={(e) => filtro.cambiar({ estado: e.target.value })}>
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </label>
        <BotonQuitarFiltros activos={filtro.activos} onQuitar={filtro.quitarTodos} />
      </div>
      <p className="contadores">{datos && `${lista.length} de ${datos.length} planteles`}</p>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <EncabezadoOrden etiqueta="Plantel" direccion={filtro.direccion} onAlternar={filtro.alternarOrden} />
              <th>Tipo</th>
              <th>Es origen en</th>
              <th>Es destino en</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => {
              const mapa = enlaceDelMapa(p);
              return (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nombre}</strong>
                    {p.comentarios && (
                      <small className="sub" title={p.comentarios}>
                        <IconoComentario size={12} /> {p.comentarios.length > 70 ? `${p.comentarios.slice(0, 70)}…` : p.comentarios}
                      </small>
                    )}
                  </td>
                  <td>{p.tipo?.nombre ?? <span className="texto-aviso">Sin tipo</span>}</td>
                  {(['ORIGEN', 'DESTINO'] as const).map((rol) => (
                    <td key={rol}>
                      <div className="insignias">
                        {p.roles
                          .filter((r) => r.rol === rol)
                          .map((r) => {
                            const proc = porId.get(r.procesoId);
                            return proc ? (
                              <span key={r.procesoId} className="etiqueta-rol" style={{ borderColor: proc.color }}>
                                <span className="chip__punto" style={{ background: proc.color }} />
                                {proc.nombre}
                              </span>
                            ) : null;
                          })}
                      </div>
                    </td>
                  ))}
                  <td>
                    <EtiquetaEstado activo={p.activo} />
                  </td>
                  <td className="acciones">
                    {mapa && (
                      <a className="boton-icono" href={mapa} target="_blank" rel="noreferrer" title="Abrir en el mapa" aria-label="Abrir en el mapa">
                        <IconoMapa size={TAM_ICONO} strokeWidth={1.75} />
                      </a>
                    )}
                    <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(p)} />
                    {puede('catalogos.borrar') && <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(p)} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {datos && lista.length === 0 && <p className="vacio">No hay planteles con esa búsqueda.</p>}
      </div>

      {edicion && (
        <Modal
          titulo={edicion.id === null ? 'Nuevo plantel' : 'Editar plantel'}
          icono={IconoPlanteles}
          onCerrar={() => setEdicion(null)}
          ancho={720}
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
              <span>Nombre *</span>
              <input maxLength={120} value={edicion.f.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} autoFocus />
            </label>
            <div className="campo">
              <span>Tipo de plantel *</span>
              <div className="con-boton">
                <select value={edicion.f.tipoPlantelId || ''} onChange={(e) => cambiar({ tipoPlantelId: Number(e.target.value) })}>
                  <option value="">Selecciona…</option>
                  {(tipos.datos ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
                <BotonIcono icono={IconoAjustes} etiqueta="Administrar tipos de plantel" onClick={() => setGestionarTipos(true)} />
              </div>
            </div>
            <label className="campo">
              <span>Latitud</span>
              <input inputMode="decimal" placeholder="15.8250" value={edicion.f.latitud} onChange={(e) => cambiar({ latitud: e.target.value })} />
            </label>
            <label className="campo">
              <span>Longitud</span>
              <input inputMode="decimal" placeholder="-87.9290" value={edicion.f.longitud} onChange={(e) => cambiar({ longitud: e.target.value })} />
            </label>
            <label className="campo campo--ancho">
              <span>Link del mapa</span>
              <div className="con-boton">
                <input
                  className="entrada-flexible"
                  type="url"
                  maxLength={500}
                  placeholder="https://maps.google.com/… (si lo dejas vacío se usa la latitud y longitud)"
                  value={edicion.f.enlaceMapa}
                  onChange={(e) => cambiar({ enlaceMapa: e.target.value })}
                />
                {mapaVistaPrevia && (
                  <a className="boton-icono" href={mapaVistaPrevia} target="_blank" rel="noreferrer" title="Probar el enlace" aria-label="Probar el enlace">
                    <IconoMapa size={TAM_ICONO} strokeWidth={1.75} />
                  </a>
                )}
              </div>
            </label>
            <label className="campo campo--ancho">
              <span>Comentarios</span>
              <textarea rows={2} maxLength={1000} value={edicion.f.comentarios} onChange={(e) => cambiar({ comentarios: e.target.value })} />
            </label>
          </div>

          <p className="nota">Marca en qué procesos es origen y/o destino (al menos una casilla).</p>
          <table className="tabla tabla--compacta">
            <thead>
              <tr>
                <th>Proceso</th>
                <th className="centrado">Origen</th>
                <th className="centrado">Destino</th>
              </tr>
            </thead>
            <tbody>
              {procesos
                .filter((p) => p.activo || edicion.f.roles.some((r) => r.procesoId === p.id))
                .map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="chip__punto" style={{ background: p.color }} /> {p.nombre}
                    </td>
                    {(['ORIGEN', 'DESTINO'] as const).map((rol) => (
                      <td key={rol} className="centrado">
                        <input
                          type="checkbox"
                          checked={tieneRol(edicion.f, p.id, rol)}
                          onChange={() => alternarRol(p.id, rol)}
                          aria-label={`${p.nombre} como ${rol.toLowerCase()}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
          <InterruptorActivo activo={edicion.f.activo} onCambiar={(activo) => cambiar({ activo })} />
          {errorForm && <p className="error">{errorForm}</p>}
        </Modal>
      )}

      {gestionarTipos && (
        <GestorCatalogo
          titulo="Tipos de plantel"
          elementos={tipos.datos ?? []}
          api={apiTiposPlantel}
          onCambio={tipos.recargar}
          onCerrar={() => setGestionarTipos(false)}
        />
      )}
    </section>
  );
}
