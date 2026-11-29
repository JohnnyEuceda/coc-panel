import { Conflicto, DatosInvalidos, NoEncontrado } from '../../coc-panel.domain/comun/errores';
import type { Reloj } from '../comun/Reloj';
import { Detencion } from '../../coc-panel.domain/detenciones/Detencion';
import type { ConsultaViajes, RepositorioDetenciones } from './contratos';

export interface DetencionIniciada {
  id: number;
  viajeId: number;
  inicioEn: string;
  motivo: string | null;
}

/** Caso de uso: el monitor marca un viaje como "detenido" y arranca el cronómetro. */
export class IniciarDetencion {
  constructor(
    private readonly detenciones: RepositorioDetenciones,
    private readonly viajes: ConsultaViajes,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(viajeId: number, motivo: string | null): Promise<DetencionIniciada> {
    const enRuta = await this.viajes.estaEnRuta(viajeId);
    if (enRuta === null) throw new NoEncontrado(`No existe el viaje ${viajeId}.`);
    if (!enRuta) throw new DatosInvalidos('Solo se puede detener un viaje en ruta.');

    if (await this.detenciones.obtenerActivaDeViaje(viajeId)) {
      throw new Conflicto('Este viaje ya tiene una detención en curso.');
    }

    const detencion = Detencion.iniciar(viajeId, this.reloj.ahora(), motivo);
    const id = await this.detenciones.crear(detencion);
    return { id, viajeId, inicioEn: detencion.inicioEn.toISOString(), motivo: detencion.motivo };
  }
}
