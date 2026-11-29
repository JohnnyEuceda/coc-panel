import { useRef, useState } from 'react';
import { ConfiguracionUmbrales } from '../features/detenciones/ConfiguracionUmbrales';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { CREDITO, JuegoCamion } from '../features/juego/JuegoCamion';
import { AdministrarProcesos } from '../features/procesos/AdministrarProcesos';
import { useSesion } from '../features/acceso/sesion';
import type { Proceso } from '../features/procesos/tipos';

interface Props {
  procesos: Proceso[];
  umbrales: UmbralConfigurado[];
  onProcesosCambiados: () => void | Promise<void>;
  onUmbralesGuardados: (u: UmbralConfigurado[]) => void;
}

const CLICS_SECRETOS = 3;
const VENTANA_MS = 1500;

/** Configuración: procesos (nombre, color, estado), tiempos del cronómetro y créditos. */
export function VistaConfiguracion({ procesos, umbrales, onProcesosCambiados, onUmbralesGuardados }: Props) {
  const { puede } = useSesion();
  const [jugando, setJugando] = useState(false);
  const clics = useRef<number[]>([]);

  // Easter egg: triple clic en el pie abre el mini juego.
  const alClicCredito = () => {
    const ahora = Date.now();
    clics.current = [...clics.current.filter((t) => ahora - t < VENTANA_MS), ahora];
    if (clics.current.length >= CLICS_SECRETOS) {
      clics.current = [];
      setJugando(true);
    }
  };

  return (
    <>
      {puede('configuracion.procesos') && (
        <AdministrarProcesos procesos={procesos} onCambio={() => void onProcesosCambiados()} />
      )}
      {puede('configuracion.tiempos') && (
        <ConfiguracionUmbrales
          procesos={procesos.filter((p) => p.activo)}
          umbrales={umbrales}
          onGuardado={onUmbralesGuardados}
        />
      )}
      {!puede('configuracion.procesos') && !puede('configuracion.tiempos') && (
        <p className="nota">Tu rol no administra procesos ni tiempos. Tu contraseña se cambia desde tu menú de usuario (arriba a la derecha).</p>
      )}
      <footer className="pie-credito" onClick={alClicCredito}>
        {CREDITO}
      </footer>
      {jugando && <JuegoCamion onCerrar={() => setJugando(false)} />}
    </>
  );
}
