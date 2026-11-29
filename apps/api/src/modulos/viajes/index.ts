import type { Reloj } from '../../shared/dominio/Reloj';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarViaje,
  AgregarComentarioViaje,
  ListarComentariosViaje,
  ConsultarHistorial,
  EliminarViaje,
  FinalizarViaje,
  ListarViajes,
  ObtenerViaje,
  RegistrarViaje,
} from './aplicacion/CasosDeUsoViajes';
import { registrarRutasViajes } from './http/rutasViajes';
import { RepositorioViajesPg } from './infraestructura/RepositorioViajesPg';

/** Vertical slice "viajes": registro, edición, finalización e historial. */
export function crearModuloViajes(db: BaseDeDatos, reloj: Reloj, zonaHoraria: string): ModuloHttp {
  const repositorio = new RepositorioViajesPg(db, zonaHoraria);
  const casos = {
    listarComentarios: new ListarComentariosViaje(repositorio),
    agregarComentario: new AgregarComentarioViaje(repositorio, reloj),
    listar: new ListarViajes(repositorio),
    historial: new ConsultarHistorial(repositorio),
    obtener: new ObtenerViaje(repositorio),
    registrar: new RegistrarViaje(repositorio, repositorio, reloj),
    actualizar: new ActualizarViaje(repositorio, repositorio, reloj),
    finalizar: new FinalizarViaje(repositorio, reloj),
    eliminar: new EliminarViaje(repositorio),
  };

  return {
    nombre: 'viajes',
    registrar: (app) => registrarRutasViajes(app, casos, reloj),
  };
}
