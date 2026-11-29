import { useState, type FormEvent } from 'react';
import { IconoMarca, IconoVer, IconoOcultar, TAM_ICONO } from '../../shared/ui/iconos';
import { apiAcceso, type UsuarioSesion } from './api';

function Marca() {
  return (
    <div className="acceso__marca">
      <span className="menu__logo" aria-hidden>
        <IconoMarca size={22} strokeWidth={1.8} />
      </span>
      <div>
        <strong>COC Panel</strong>
        <span>Centro de Operaciones y Control</span>
      </div>
    </div>
  );
}

function CampoContrasena(props: {
  etiqueta: string;
  valor: string;
  onCambiar: (v: string) => void;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="campo">
      <span>{props.etiqueta}</span>
      <span className="acceso__contrasena">
        <input
          type={visible ? 'text' : 'password'}
          required
          maxLength={128}
          value={props.valor}
          onChange={(e) => props.onCambiar(e.target.value)}
          autoComplete={props.autoComplete}
          autoFocus={props.autoFocus}
        />
        <button
          type="button"
          className="boton-icono"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          title={visible ? 'Ocultar' : 'Mostrar'}
        >
          {visible ? <IconoOcultar size={TAM_ICONO} /> : <IconoVer size={TAM_ICONO} />}
        </button>
      </span>
    </label>
  );
}

export function PantallaInicioSesion({ onEntrar }: { onEntrar: (u: UsuarioSesion) => void }) {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      onEntrar(await apiAcceso.iniciar(correo, contrasena));
    } catch (err) {
      setError((err as Error).message);
      setContrasena('');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="acceso">
      <form className="acceso__tarjeta" onSubmit={enviar}>
        <Marca />
        <h1>Iniciar sesión</h1>
        <label className="campo">
          <span>Correo</span>
          <input
            type="email"
            required
            maxLength={160}
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>
        <CampoContrasena etiqueta="Contraseña" valor={contrasena} onCambiar={setContrasena} autoComplete="current-password" />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? 'Verificando…' : 'Entrar'}
        </button>
        <p className="nota">¿Olvidaste tu contraseña? Pídele a tu gerente de centro que la restablezca.</p>
      </form>
      <img className="logo-cmi logo-cmi--dia acceso__logo" src="/cmi-logo.png" alt="CMI · Corporación Multi Inversiones" />
      <img className="logo-cmi logo-cmi--noche acceso__logo" src="/cmi-logo-blanco.png" alt="CMI · Corporación Multi Inversiones" />
    </div>
  );
}

interface PropsCambio {
  usuario: UsuarioSesion;
  onCambiada: (u: UsuarioSesion) => void;
  onSalir?: () => void;
  /** true = contraseña temporal: no se puede usar el sistema sin cambiarla. */
  obligatorio?: boolean;
}

/** Formulario de cambio de contraseña (pantalla completa u obligatoria tras una temporal). */
export function FormularioCambioContrasena({ usuario, onCambiada, onSalir, obligatorio }: PropsCambio) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva !== repetir) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      onCambiada(await apiAcceso.cambiarContrasena(actual, nueva));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="acceso__formulario" onSubmit={enviar}>
      {obligatorio && (
        <p className="aviso">
          Hola, {usuario.nombreCompleto}. Estás usando una contraseña temporal: crea una propia para continuar.
        </p>
      )}
      <CampoContrasena
        etiqueta={obligatorio ? 'Contraseña temporal' : 'Contraseña actual'}
        valor={actual}
        onCambiar={setActual}
        autoComplete="current-password"
        autoFocus
      />
      <CampoContrasena etiqueta="Contraseña nueva" valor={nueva} onCambiar={setNueva} autoComplete="new-password" />
      <CampoContrasena etiqueta="Repite la contraseña nueva" valor={repetir} onCambiar={setRepetir} autoComplete="new-password" />
      <p className="nota">Mínimo 10 caracteres, con al menos una letra y un número. Al cambiarla se cierran tus otras sesiones.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="acceso__acciones">
        {onSalir && (
          <button type="button" className="boton boton--fantasma" onClick={onSalir}>
            {obligatorio ? 'Salir' : 'Cancelar'}
          </button>
        )}
        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Cambiar contraseña'}
        </button>
      </div>
    </form>
  );
}

export function PantallaCambioContrasena(props: PropsCambio) {
  return (
    <div className="acceso">
      <div className="acceso__tarjeta">
        <Marca />
        <h1>Crea tu contraseña</h1>
        <FormularioCambioContrasena {...props} />
      </div>
    </div>
  );
}
