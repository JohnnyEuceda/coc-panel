import type { Reloj } from '../../coc-panel.applications/comun/Reloj';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ActualizarViaje, AgregarComentarioViaje, ListarComentariosViaje, ConsultarHistorial, EliminarViaje, FinalizarViaje, ListarViajes, ObtenerViaje, RegistrarViaje } from '../../coc-panel.applications/viajes/CasosDeUsoViajes';
import { registrarRutasViajes } from './rutasViajes';
import { RepositorioViajesPg } from '../../coc-panel.infrastructure/viajes/RepositorioViajesPg';

/** Controlador "viajes": registro, edición, finalización e historial. */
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
