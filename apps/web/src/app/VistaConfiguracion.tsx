import { ConfiguracionUmbrales } from '../features/detenciones/ConfiguracionUmbrales';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { AdministrarProcesos } from '../features/procesos/AdministrarProcesos';
import type { Proceso } from '../features/procesos/tipos';

interface Props {
  procesos: Proceso[];
  umbrales: UmbralConfigurado[];
  onProcesosCambiados: () => void | Promise<void>;
  onUmbralesGuardados: (u: UmbralConfigurado[]) => void;
}

/** Configuración: procesos (nombre, color, estado) y tiempos del cronómetro. */
export function VistaConfiguracion({ procesos, umbrales, onProcesosCambiados, onUmbralesGuardados }: Props) {
  return (
    <>
      <AdministrarProcesos procesos={procesos} onCambio={() => void onProcesosCambiados()} />
      <ConfiguracionUmbrales
        procesos={procesos.filter((p) => p.activo)}
        umbrales={umbrales}
        onGuardado={onUmbralesGuardados}
      />
    </>
  );
}
