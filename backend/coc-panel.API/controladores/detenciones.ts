import type { Reloj } from '../../coc-panel.applications/comun/Reloj';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { FinalizarDetencion } from '../../coc-panel.applications/detenciones/FinalizarDetencion';
import { ListarUmbrales, ReemplazarUmbrales } from '../../coc-panel.applications/detenciones/GestionarUmbrales';
import { IniciarDetencion } from '../../coc-panel.applications/detenciones/IniciarDetencion';
import { registrarRutasDetenciones } from './rutasDetenciones';
import { ConsultaViajesPg, RepositorioDetencionesPg, RepositorioUmbralesPg } from '../../coc-panel.infrastructure/detenciones/RepositoriosDetencionesPg';

/** Controlador "detenciones": cronómetro asistido y umbrales configurables. */
export function crearModuloDetenciones(db: BaseDeDatos, reloj: Reloj): ModuloHttp {
  const detenciones = new RepositorioDetencionesPg(db);
  const umbrales = new RepositorioUmbralesPg(db);
  const casos = {
    iniciar: new IniciarDetencion(detenciones, new ConsultaViajesPg(db), reloj),
    finalizar: new FinalizarDetencion(detenciones, reloj),
    listarUmbrales: new ListarUmbrales(umbrales),
    reemplazarUmbrales: new ReemplazarUmbrales(umbrales),
  };

  return {
    nombre: 'detenciones',
    registrar: (app) => registrarRutasDetenciones(app, casos),
  };
}
