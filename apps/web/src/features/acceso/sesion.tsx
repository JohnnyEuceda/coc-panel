import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EVENTO_SESION_VENCIDA } from '../../shared/api/http';
import { apiAcceso, type Permiso, type UsuarioSesion } from './api';
import { PantallaCambioContrasena, PantallaInicioSesion } from './PantallasAcceso';

interface ValorSesion {
  usuario: UsuarioSesion;
  /** ¿Tiene este permiso? (el usuario global siempre sí). */
  puede: (permiso: Permiso) => boolean;
  actualizar: (u: UsuarioSesion) => void;
  cerrarSesion: () => Promise<void>;
}

const Contexto = createContext<ValorSesion | null>(null);

/** Sesión del usuario actual. Solo se usa dentro de <ProveedorSesion>. */
export function useSesion(): ValorSesion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion fuera de ProveedorSesion');
  return valor;
}

/**
 * Puerta de entrada: sin sesión muestra el inicio de sesión; con contraseña
 * temporal obliga a cambiarla; si todo está bien, muestra la aplicación.
 * Ocultar botones según permisos es comodidad: la API vuelve a validar todo.
 */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    apiAcceso
      .sesion()
      .then(setUsuario, () => setUsuario(null))
      .finally(() => setVerificando(false));
    const alVencer = () => setUsuario(null);
    window.addEventListener(EVENTO_SESION_VENCIDA, alVencer);
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, alVencer);
  }, []);

  const cerrarSesion = useCallback(async () => {
    await apiAcceso.cerrar().catch(() => undefined);
    setUsuario(null);
  }, []);

  const valor = useMemo<ValorSesion | null>(
    () =>
      usuario
        ? {
            usuario,
            puede: (p) => usuario.esGlobal || usuario.permisos.includes(p),
            actualizar: setUsuario,
            cerrarSesion,
          }
        : null,
    [usuario, cerrarSesion],
  );

  if (verificando) return <div className="acceso"><p className="nota">Cargando…</p></div>;
  if (!usuario || !valor) return <PantallaInicioSesion onEntrar={setUsuario} />;
  if (usuario.debeCambiarContrasena) {
    return <PantallaCambioContrasena usuario={usuario} onCambiada={setUsuario} onSalir={cerrarSesion} obligatorio />;
  }
  // key: al cambiar de centro (usuario global) se vuelve a montar todo con los datos del nuevo centro.
  return (
    <Contexto.Provider value={valor} key={`${usuario.id}-${usuario.centroActivo.id}`}>
      {children}
    </Contexto.Provider>
  );
}
