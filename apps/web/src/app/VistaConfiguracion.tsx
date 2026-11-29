import { useRef, useState } from 'react';
import { ConfiguracionUmbrales } from '../features/detenciones/ConfiguracionUmbrales';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { CREDITO, JuegoCamion } from '../features/juego/JuegoCamion';
import { AdministrarProcesos } from '../features/procesos/AdministrarProcesos';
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
      <AdministrarProcesos procesos={procesos} onCambio={() => void onProcesosCambiados()} />
      <ConfiguracionUmbrales
        procesos={procesos.filter((p) => p.activo)}
        umbrales={umbrales}
        onGuardado={onUmbralesGuardados}
      />
      <footer className="pie-credito" onClick={alClicCredito}>
        {CREDITO}
      </footer>
      {jugando && <JuegoCamion onCerrar={() => setJugando(false)} />}
    </>
  );
}
