import { useState, type FormEvent } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { Modal } from '../../shared/ui/Modal';
import { IconoAgregar, IconoBorrar, IconoEditar, IconoRoles, TAM_ICONO } from '../../shared/ui/iconos';
import { apiUsuarios, type DatosRol, type PermisoCatalogo, type Rol } from './api';

/** Solo el usuario global: roles como combinaciones libres de permisos. */
export function VistaRoles() {
  const roles = useCarga(() => apiUsuarios.roles());
  const permisos = useCarga(() => apiUsuarios.permisos());
  const [editando, setEditando] = useState<Rol | 'nuevo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const total = permisos.datos?.length ?? 0;

  const eliminar = async (r: Rol) => {
    if (!window.confirm(`¿Borrar el rol "${r.nombre}"?`)) return;
    try {
      await apiUsuarios.eliminarRol(r.id);
      void roles.recargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <p className="nota">
          Los roles son de toda la plataforma: un gerente de centro los asigna a su equipo, pero solo los que no superan
          sus propios permisos. Los cambios aplican de inmediato.
        </p>
        <button className="boton" onClick={() => setEditando('nuevo')} disabled={!permisos.datos}>
          <IconoAgregar size={TAM_ICONO} /> Nuevo rol
        </button>
      </div>
      {(roles.error || error) && <p className="error">{roles.error ?? error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Rol</th>
              <th>Descripción</th>
              <th className="num">Permisos</th>
              <th className="num">Usuarios</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {roles.datos?.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.nombre}</strong>
                </td>
                <td className="sub-linea">{r.descripcion ?? '—'}</td>
                <td className="num">
                  {r.permisos.length} / {total}
                </td>
                <td className="num">{r.usuarios}</td>
                <td className="acciones">
                  <button className="boton-icono" onClick={() => setEditando(r)} title="Editar" aria-label={`Editar ${r.nombre}`}>
                    <IconoEditar size={TAM_ICONO} />
                  </button>
                  <button
                    className="boton-icono boton-icono--peligro"
                    onClick={() => void eliminar(r)}
                    disabled={r.usuarios > 0}
                    title={r.usuarios > 0 ? 'Tiene usuarios asignados' : 'Borrar'}
                    aria-label={`Borrar ${r.nombre}`}
                  >
                    <IconoBorrar size={TAM_ICONO} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editando && permisos.datos && (
        <FormularioRol
          rol={editando === 'nuevo' ? null : editando}
          catalogo={permisos.datos}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            void roles.recargar();
          }}
        />
      )}
    </section>
  );
}

function FormularioRol(props: { rol: Rol | null; catalogo: PermisoCatalogo[]; onCerrar: () => void; onGuardado: () => void }) {
  const [d, setD] = useState<DatosRol>({
    nombre: props.rol?.nombre ?? '',
    descripcion: props.rol?.descripcion ?? '',
    permisos: props.rol?.permisos ?? ['monitoreo.ver'],
  });
  const [error, setError] = useState<string | null>(null);
  const grupos = [...new Set(props.catalogo.map((p) => p.grupo))];

  const alternar = (clave: string) =>
    setD((x) => ({ ...x, permisos: x.permisos.includes(clave) ? x.permisos.filter((p) => p !== clave) : [...x.permisos, clave] }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const datos = { ...d, descripcion: d.descripcion?.trim() || null };
    try {
      if (props.rol) await apiUsuarios.actualizarRol(props.rol.id, datos);
      else await apiUsuarios.crearRol(datos);
      props.onGuardado();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <Modal
      titulo={props.rol ? props.rol.nombre : 'Nuevo rol'}
      icono={IconoRoles}
      onCerrar={props.onCerrar}
      pie={
        <>
          <button type="button" className="boton boton--fantasma" onClick={props.onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" form="form-rol">
            Guardar
          </button>
        </>
      }
    >
      <form id="form-rol" className="rejilla" onSubmit={enviar}>
        <label className="campo">
          <span>Nombre *</span>
          <input required maxLength={60} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} autoFocus />
        </label>
        <label className="campo">
          <span>Descripción</span>
          <input maxLength={200} value={d.descripcion ?? ''} onChange={(e) => setD({ ...d, descripcion: e.target.value })} />
        </label>
        {grupos.map((g) => (
          <fieldset key={g} className="campo campo--ancho grupo-casillas grupo-casillas--columna">
            <legend>{g}</legend>
            {props.catalogo
              .filter((p) => p.grupo === g)
              .map((p) => (
                <label key={p.clave} className="casilla">
                  <input type="checkbox" checked={d.permisos.includes(p.clave)} onChange={() => alternar(p.clave)} />
                  {p.descripcion}
                </label>
              ))}
          </fieldset>
        ))}
      </form>
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
