import { useEffect, useRef, useState } from 'react';
import { Modal } from '../../shared/ui/Modal';
import { IconoCandado, IconoCentros, IconoPerfil, IconoSalir, TAM_ICONO } from '../../shared/ui/iconos';
import { apiCentros, type Centro } from '../centros/api';
import { apiAcceso } from './api';
import { FormularioCambioContrasena } from './PantallasAcceso';
import { useSesion } from './sesion';

/** Botón con el nombre del usuario: rol, centro, cambio de contraseña y salida. */
export function MenuUsuario() {
  const { usuario, actualizar, cerrarSesion } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [cambiando, setCambiando] = useState(false);
  const [centros, setCentros] = useState<Centro[]>([]);
  const [error, setError] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (usuario.esGlobal) apiCentros.listar().then(setCentros, () => undefined);
  }, [usuario.esGlobal]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    window.addEventListener('mousedown', fuera);
    return () => window.removeEventListener('mousedown', fuera);
  }, [abierto]);

  const cambiarCentro = async (id: number) => {
    try {
      actualizar(await apiAcceso.cambiarCentro(id));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const iniciales = usuario.nombreCompleto
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="menu-usuario" ref={caja}>
      <button
        className="menu-usuario__boton"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        title={usuario.nombreCompleto}
      >
        <span className="menu-usuario__avatar" aria-hidden>
          {iniciales || <IconoPerfil size={TAM_ICONO} />}
        </span>
        <span className="menu-usuario__nombre">{usuario.nombreCompleto}</span>
      </button>

      {abierto && (
        <div className="menu-usuario__panel" role="menu">
          <div className="menu-usuario__datos">
            <strong>{usuario.nombreCompleto}</strong>
            <span>{usuario.correo}</span>
            <span className="sub">
              {usuario.esGlobal ? 'Administrador global' : usuario.rol?.nombre}
              {!usuario.esGlobal && ` · Operador #${usuario.numero}`}
            </span>
          </div>

          {usuario.esGlobal ? (
            <label className="campo">
              <span>
                <IconoCentros size={14} /> Centro en el que trabajas
              </span>
              <select value={usuario.centroActivo.id} onChange={(e) => void cambiarCentro(Number(e.target.value))}>
                {centros.length === 0 && <option value={usuario.centroActivo.id}>{usuario.centroActivo.nombre}</option>}
                {centros.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                    {c.activo ? '' : ' (inactivo)'}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="sub">
              <IconoCentros size={14} /> {usuario.centroActivo.nombre}
            </p>
          )}
          {error && <p className="error">{error}</p>}

          <button className="menu-usuario__opcion" onClick={() => { setCambiando(true); setAbierto(false); }}>
            <IconoCandado size={TAM_ICONO} /> Cambiar contraseña
          </button>
          <button className="menu-usuario__opcion" onClick={() => void cerrarSesion()}>
            <IconoSalir size={TAM_ICONO} /> Cerrar sesión
          </button>
        </div>
      )}

      {cambiando && (
        <Modal titulo="Cambiar contraseña" icono={IconoCandado} onCerrar={() => setCambiando(false)} ancho={460}>
          <FormularioCambioContrasena
            usuario={usuario}
            onCambiada={(u) => {
              actualizar(u);
              setCambiando(false);
            }}
            onSalir={() => setCambiando(false)}
          />
        </Modal>
      )}
    </div>
  );
}
