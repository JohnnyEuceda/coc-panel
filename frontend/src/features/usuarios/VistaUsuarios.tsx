import { useState, type FormEvent } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { formatearFechaHora } from '../../shared/lib/formato';
import { EtiquetaEstado, InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { IconoAgregar, IconoCandado, IconoCopiar, IconoEditar, IconoUsuarios, TAM_ICONO } from '../../shared/ui/iconos';
import { useSesion } from '../acceso/sesion';
import { apiUsuarios, type DatosUsuario, type Rol, type Usuario } from './api';

/** Equipo del centro: operadores, gerentes, etc. Solo se asignan roles "iguales o menores". */
export function VistaUsuarios() {
  const { usuario: yo } = useSesion();
  const usuarios = useCarga(() => apiUsuarios.listar());
  const roles = useCarga(() => apiUsuarios.roles());
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null);
  const [temporal, setTemporal] = useState<{ nombre: string; correo: string; contrasena: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const restablecer = async (u: Usuario) => {
    if (!window.confirm(`¿Generar una contraseña temporal nueva para ${u.nombreCompleto}? Se cerrarán sus sesiones.`)) return;
    try {
      const r = await apiUsuarios.restablecer(u.id);
      setTemporal({ nombre: u.nombreCompleto, correo: u.correo, contrasena: r.contrasenaTemporal });
      void usuarios.recargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <p className="nota">
          Usuarios de <strong>{yo.centroActivo.nombre}</strong>. El número de operador lo asigna el sistema. Solo puedes
          asignar roles cuyos permisos tú también tienes.
        </p>
        <button className="boton" onClick={() => setEditando('nuevo')} disabled={!roles.datos}>
          <IconoAgregar size={TAM_ICONO} /> Nuevo usuario
        </button>
      </div>
      {(usuarios.error || error) && <p className="error">{usuarios.error ?? error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Teléfono</th>
              <th>Rol</th>
              <th>Último acceso</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {usuarios.datos?.length === 0 && (
              <tr>
                <td colSpan={8} className="vacio">
                  Todavía no hay usuarios en este centro.
                </td>
              </tr>
            )}
            {usuarios.datos?.map((u) => (
              <tr key={u.id}>
                <td className="num mono">{u.numero}</td>
                <td>
                  <strong>{u.nombreCompleto}</strong>
                  {u.id === yo.id && <span className="etiqueta">tú</span>}
                  {u.debeCambiarContrasena && <span className="sub">Contraseña temporal pendiente</span>}
                </td>
                <td>{u.correo}</td>
                <td>{u.telefono ?? '—'}</td>
                <td>{u.rol?.nombre}</td>
                <td>{u.ultimoAcceso ? formatearFechaHora(u.ultimoAcceso) : 'Nunca'}</td>
                <td>
                  <EtiquetaEstado activo={u.activo} />
                </td>
                <td className="acciones">
                  <button className="boton-icono" onClick={() => setEditando(u)} title="Editar" aria-label={`Editar ${u.nombreCompleto}`}>
                    <IconoEditar size={TAM_ICONO} />
                  </button>
                  {u.id !== yo.id && (
                    <button
                      className="boton-icono"
                      onClick={() => void restablecer(u)}
                      title="Restablecer contraseña"
                      aria-label={`Restablecer contraseña de ${u.nombreCompleto}`}
                    >
                      <IconoCandado size={TAM_ICONO} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editando && roles.datos && (
        <FormularioUsuario
          usuario={editando === 'nuevo' ? null : editando}
          roles={roles.datos}
          esYo={editando !== 'nuevo' && editando.id === yo.id}
          onCerrar={() => setEditando(null)}
          onGuardado={(t) => {
            setEditando(null);
            if (t) setTemporal(t);
            void usuarios.recargar();
          }}
        />
      )}
      {temporal && <AvisoContrasenaTemporal {...temporal} onCerrar={() => setTemporal(null)} />}
    </section>
  );
}

function FormularioUsuario(props: {
  usuario: Usuario | null;
  roles: Rol[];
  esYo: boolean;
  onCerrar: () => void;
  onGuardado: (temporal?: { nombre: string; correo: string; contrasena: string }) => void;
}) {
  const u = props.usuario;
  const asignables = props.roles.filter((r) => r.asignable || r.id === u?.rol?.id);
  const [d, setD] = useState<DatosUsuario>({
    nombre1: u?.nombre1 ?? '',
    nombre2: u?.nombre2 ?? '',
    apellido1: u?.apellido1 ?? '',
    apellido2: u?.apellido2 ?? '',
    correo: u?.correo ?? '',
    telefono: u?.telefono ?? '',
    rolId: u?.rol?.id ?? asignables.find((r) => r.nombre === 'Operador')?.id ?? asignables[0]?.id ?? 0,
    activo: u?.activo ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (c: Partial<DatosUsuario>) => setD((x) => ({ ...x, ...c }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      if (u) {
        await apiUsuarios.actualizar(u.id, d);
        props.onGuardado();
      } else {
        const r = await apiUsuarios.crear(d);
        props.onGuardado({ nombre: r.usuario.nombreCompleto, correo: r.usuario.correo, contrasena: r.contrasenaTemporal });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const rolElegido = props.roles.find((r) => r.id === d.rolId);

  return (
    <Modal
      titulo={u ? `${u.nombreCompleto} · #${u.numero}` : 'Nuevo usuario'}
      icono={IconoUsuarios}
      onCerrar={props.onCerrar}
      pie={
        <>
          <button type="button" className="boton boton--fantasma" onClick={props.onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" form="form-usuario" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id="form-usuario" className="rejilla" onSubmit={enviar}>
        <label className="campo">
          <span>Primer nombre *</span>
          <input required maxLength={40} value={d.nombre1} onChange={(e) => cambiar({ nombre1: e.target.value })} autoFocus />
        </label>
        <label className="campo">
          <span>Segundo nombre</span>
          <input maxLength={40} value={d.nombre2 ?? ''} onChange={(e) => cambiar({ nombre2: e.target.value })} />
        </label>
        <label className="campo">
          <span>Primer apellido *</span>
          <input required maxLength={40} value={d.apellido1} onChange={(e) => cambiar({ apellido1: e.target.value })} />
        </label>
        <label className="campo">
          <span>Segundo apellido</span>
          <input maxLength={40} value={d.apellido2 ?? ''} onChange={(e) => cambiar({ apellido2: e.target.value })} />
        </label>
        <label className="campo">
          <span>Correo * (con él inicia sesión)</span>
          <input type="email" required maxLength={160} value={d.correo} onChange={(e) => cambiar({ correo: e.target.value })} />
        </label>
        <label className="campo">
          <span>Teléfono</span>
          <input maxLength={30} value={d.telefono ?? ''} onChange={(e) => cambiar({ telefono: e.target.value })} />
        </label>
        <label className="campo campo--ancho">
          <span>Rol *</span>
          <select required value={d.rolId || ''} disabled={props.esYo} onChange={(e) => cambiar({ rolId: Number(e.target.value) })}>
            {asignables.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
          {rolElegido?.descripcion && <span className="sub">{rolElegido.descripcion}</span>}
          {props.esYo && <span className="sub">No puedes cambiar tu propio rol.</span>}
        </label>
        {!props.esYo && (
          <div className="campo--ancho">
            <InterruptorActivo activo={d.activo} onCambiar={(activo) => cambiar({ activo })} />
          </div>
        )}
        {!u && <p className="nota campo--ancho">Al guardar se genera una contraseña temporal; el usuario deberá cambiarla al entrar.</p>}
      </form>
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}

function AvisoContrasenaTemporal(props: { nombre: string; correo: string; contrasena: string; onCerrar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    await navigator.clipboard.writeText(props.contrasena).catch(() => undefined);
    setCopiado(true);
  };
  return (
    <Modal titulo="Contraseña temporal" icono={IconoCandado} onCerrar={props.onCerrar} ancho={480}
      pie={<button className="boton" onClick={props.onCerrar}>Listo</button>}>
      <p>
        Entrégale estos datos a <strong>{props.nombre}</strong> por un medio seguro. <strong>No se volverán a mostrar.</strong>
      </p>
      <dl className="datos-acceso">
        <dt>Correo</dt>
        <dd className="mono">{props.correo}</dd>
        <dt>Contraseña temporal</dt>
        <dd className="mono datos-acceso__clave">
          {props.contrasena}
          <button className="boton-icono" onClick={() => void copiar()} title="Copiar" aria-label="Copiar contraseña">
            <IconoCopiar size={TAM_ICONO} />
          </button>
        </dd>
      </dl>
      {copiado && <p className="nota">Copiada al portapapeles.</p>}
      <p className="nota">Al entrar por primera vez, el sistema le pedirá crear su propia contraseña.</p>
    </Modal>
  );
}
