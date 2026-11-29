import { NoEncontrado, Prohibido } from '../../../shared/dominio/errores';
import type { Reloj } from '../../../shared/dominio/Reloj';
import { textoOpcional, textoRequerido } from '../../../shared/dominio/validacion';
import {
  MAX_COMENTARIO,
  validarCoherencia,
  type ComentarioViaje,
  validarEdicionViaje,
  validarNuevoViaje,
  validarPuedeFinalizar,
  type DatosEdicionViaje,
  type FiltroHistorial,
  type FiltroViajes,
  type NuevoViaje,
  type PaginaHistorial,
  type ViajeDetalle,
  type ViajeEditable,
} from '../dominio/Viaje';
import type { ConsultaReglasViaje, RepositorioViajes } from '../dominio/RepositorioViajes';

const noExiste = (id: number) => new NoEncontrado(`No existe el viaje ${id}.`);

/** Viajes de los procesos seleccionados, ordenados por proceso y salida. */
export class ListarViajes {
  constructor(private readonly repositorio: RepositorioViajes) {}

  async ejecutar(filtro: FiltroViajes): Promise<ViajeDetalle[]> {
    if (filtro.procesoIds.length === 0) return [];
    return this.repositorio.listar(filtro);
  }
}

export class ConsultarHistorial {
  constructor(private readonly repositorio: RepositorioViajes) {}

  ejecutar(filtro: FiltroHistorial): Promise<PaginaHistorial> {
    return this.repositorio.historial(filtro);
  }
}

export class ObtenerViaje {
  constructor(private readonly repositorio: RepositorioViajes) {}

  async ejecutar(id: number): Promise<ViajeEditable> {
    const viaje = await this.repositorio.obtener(id);
    if (!viaje) throw noExiste(id);
    return viaje;
  }
}

export class RegistrarViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reglas: ConsultaReglasViaje,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(viaje: NuevoViaje): Promise<{ id: number }> {
    const limpio = { ...viaje, observaciones: textoOpcional(viaje.observaciones, 'Las observaciones', 500) };
    validarNuevoViaje(limpio, this.reloj.ahora());
    validarCoherencia(limpio, await this.reglas.hechos(limpio));
    return { id: await this.repositorio.registrar(limpio) };
  }
}

export class ActualizarViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reglas: ConsultaReglasViaje,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    id: number,
    datos: DatosEdicionViaje,
    puede: { enRuta: boolean; finalizados: boolean } = { enRuta: true, finalizados: true },
  ): Promise<void> {
    const actual = await this.repositorio.obtener(id);
    if (!actual) throw noExiste(id);
    // Regla por rol: editar en ruta y editar finalizados son permisos distintos.
    if (actual.estado === 'EN_RUTA' ? !puede.enRuta : !puede.finalizados) {
      throw new Prohibido(actual.estado === 'EN_RUTA' ? 'No tienes permiso para editar viajes en ruta.' : 'No tienes permiso para editar viajes finalizados.');
    }

    const limpio = validarEdicionViaje(
      {
        ...datos,
        observaciones: textoOpcional(datos.observaciones, 'Las observaciones', 500),
        observacionFinal: textoOpcional(datos.observacionFinal, 'El comentario final', 500),
      },
      actual.estado,
      this.reloj.ahora(),
    );
    validarCoherencia(limpio, await this.reglas.hechos(limpio), actual);
    await this.repositorio.actualizar(id, limpio);
  }
}

export class FinalizarViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: number, observacionFinal: string | null): Promise<void> {
    const estado = await this.repositorio.obtenerEstado(id);
    if (estado === null) throw noExiste(id);
    validarPuedeFinalizar(estado);
    await this.repositorio.finalizar(
      id,
      this.reloj.ahora(),
      textoOpcional(observacionFinal, 'El comentario final', 500),
    );
  }
}

export class ListarComentariosViaje {
  constructor(private readonly repositorio: RepositorioViajes) {}

  async ejecutar(viajeId: number): Promise<ComentarioViaje[]> {
    if ((await this.repositorio.obtenerEstado(viajeId)) === null) throw noExiste(viajeId);
    return this.repositorio.listarComentarios(viajeId);
  }
}

/** Agrega un comentario histórico (en ruta o finalizado). No se editan ni borran. */
export class AgregarComentarioViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(viajeId: number, texto: string): Promise<ComentarioViaje> {
    const limpio = textoRequerido(texto, 'El comentario', MAX_COMENTARIO);
    if ((await this.repositorio.obtenerEstado(viajeId)) === null) throw noExiste(viajeId);
    return this.repositorio.agregarComentario(viajeId, limpio, this.reloj.ahora());
  }
}

/** Borra el viaje y sus detenciones. */
export class EliminarViaje {
  constructor(private readonly repositorio: RepositorioViajes) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
