import type { Reloj } from '../../shared/dominio/Reloj';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { FinalizarViaje } from './aplicacion/FinalizarViaje';
import { ListarViajes } from './aplicacion/ListarViajes';
import { RegistrarViaje } from './aplicacion/RegistrarViaje';
import { registrarRutasViajes } from './http/rutasViajes';
import { RepositorioViajesPg } from './infraestructura/RepositorioViajesPg';

/** Vertical slice "viajes". */
export function crearModuloViajes(db: BaseDeDatos, reloj: Reloj): ModuloHttp {
  const repositorio = new RepositorioViajesPg(db);
  const casos = {
    listar: new ListarViajes(repositorio),
    registrar: new RegistrarViaje(repositorio, reloj),
    finalizar: new FinalizarViaje(repositorio, reloj),
  };

  return {
    nombre: 'viajes',
    registrar: (app) => registrarRutasViajes(app, casos, reloj),
  };
}
