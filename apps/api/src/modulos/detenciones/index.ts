import type { Reloj } from '../../shared/dominio/Reloj';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { FinalizarDetencion } from './aplicacion/FinalizarDetencion';
import { ListarUmbrales, ReemplazarUmbrales } from './aplicacion/GestionarUmbrales';
import { IniciarDetencion } from './aplicacion/IniciarDetencion';
import { registrarRutasDetenciones } from './http/rutasDetenciones';
import {
  ConsultaViajesPg,
  RepositorioDetencionesPg,
  RepositorioUmbralesPg,
} from './infraestructura/RepositoriosDetencionesPg';

/** Vertical slice "detenciones": cronómetro asistido y umbrales configurables. */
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
