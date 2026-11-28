import { useMemo, useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { coincide } from '../../shared/lib/texto';
import { EtiquetaEstado, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoAgregar, IconoBorrar, IconoEditar, IconoPlanteles, TAM_ICONO } from '../../shared/ui/iconos';
import type { Proceso } from '../procesos/tipos';
import { apiPlanteles, type DatosPlantel, type Plantel, type Rol } from './api';

const tieneRol = (d: DatosPlantel, procesoId: number, rol: Rol) =>
  d.roles.some((r) => r.procesoId === procesoId && r.rol === rol);

/**
 * Planteles (orígenes y destinos). Cada plantel marca, por proceso, si es
 * Origen, Destino o ambos.
 */
export function VistaPlanteles({ procesos }: { procesos: Proceso[] }) {
  const { datos, error, recargar } = useCarga(() => apiPlanteles.listar());
  const [busqueda, setBusqueda] = useState('');
  const [edicion, setEdicion] = useState<{ id: number | null; d: DatosPlantel } | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);

  const lista = (datos ?? []).filter((p) => coincide(busqueda, p.nombre));

  const abrir = (p?: Plantel) => {
    setErrorForm(null);
    setEdicion({ id: p?.id ?? null, d: { nombre: p?.nombre ?? '', activo: p?.activo ?? true, roles: p?.roles ?? [] } });
  };

  const alternarRol = (procesoId: number, rol: Rol) =>
    setEdicion((x) => {
      if (!x) return x;
      const roles = tieneRol(x.d, procesoId, rol)
        ? x.d.roles.filter((r) => !(r.procesoId === procesoId && r.rol === rol))
        : [...x.d.roles, { procesoId, rol }];
      return { ...x, d: { ...x.d, roles } };
    });

  const guardar = async () => {
    if (!edicion) return;
    try {
      await apiPlanteles.guardar(edicion.id, edicion.d);
      setEdicion(null);
      await recargar();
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

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <h2>Orígenes y destinos por proceso</h2>
        <button className="boton" onClick={() => abrir()}>
          <IconoAgregar size={TAM_ICONO} /> Nuevo plantel
        </button>
      </div>
      <div className="filtros filtros--compactos">
        <label className="campo">
          <span>Buscar</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Nombre del plantel" />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Plantel</th>
              <th>Es origen en</th>
              <th>Es destino en</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.nombre}</strong>
                </td>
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
                  <BotonIcono icono={IconoEditar} etiqueta="Editar" onClick={() => abrir(p)} />
                  <BotonIcono icono={IconoBorrar} etiqueta="Borrar" peligro onClick={() => eliminar(p)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {datos && lista.length === 0 && <p className="vacio">No hay planteles con esa búsqueda.</p>}
      </div>

      {edicion && (
        <Modal
          titulo={edicion.id === null ? 'Nuevo plantel' : 'Editar plantel'}
          icono={IconoPlanteles}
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
          <p className="nota">Marca en qué procesos es origen y/o destino (al menos uno).</p>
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
                .filter((p) => p.activo || edicion.d.roles.some((r) => r.procesoId === p.id))
                .map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="chip__punto" style={{ background: p.color }} /> {p.nombre}
                    </td>
                    {(['ORIGEN', 'DESTINO'] as const).map((rol) => (
                      <td key={rol} className="centrado">
                        <input
                          type="checkbox"
                          checked={tieneRol(edicion.d, p.id, rol)}
                          onChange={() => alternarRol(p.id, rol)}
                          aria-label={`${p.nombre} como ${rol.toLowerCase()}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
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
