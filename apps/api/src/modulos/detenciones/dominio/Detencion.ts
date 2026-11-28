import { Conflicto, DatosInvalidos } from '../../../shared/dominio/errores';
import type { Umbral } from './Umbral';

/**
 * Detención de un viaje (cronómetro asistido). Entidad inmutable:
 * las operaciones devuelven una nueva instancia.
 */
export class Detencion {
  constructor(
    readonly id: number | null,
    readonly viajeId: number,
    readonly inicioEn: Date,
    readonly finEn: Date | null,
    readonly motivo: string | null,
  ) {}

  static iniciar(viajeId: number, ahora: Date, motivo: string | null): Detencion {
    return new Detencion(null, viajeId, ahora, null, normalizarMotivo(motivo));
  }

  get activa(): boolean {
    return this.finEn === null;
  }

  /** Minutos completos detenido hasta "ahora" (o hasta el fin si ya terminó). */
  minutosTranscurridos(ahora: Date): number {
    const hasta = this.finEn ?? ahora;
    return Math.max(0, Math.floor((hasta.getTime() - this.inicioEn.getTime()) / 60_000));
  }

  /** Umbrales ya alcanzados, de menor a mayor. */
  umbralesAlcanzados(umbrales: readonly Umbral[], ahora: Date): Umbral[] {
    const minutos = this.minutosTranscurridos(ahora);
    return [...umbrales].filter((u) => u.minutos <= minutos).sort((a, b) => a.minutos - b.minutos);
  }

  finalizar(ahora: Date, motivo: string | null): Detencion {
    if (!this.activa) throw new Conflicto('La detención ya fue finalizada.');
    if (ahora.getTime() < this.inicioEn.getTime()) {
      throw new DatosInvalidos('El fin de la detención no puede ser anterior a su inicio.');
    }
    return new Detencion(this.id, this.viajeId, this.inicioEn, ahora, normalizarMotivo(motivo) ?? this.motivo);
  }
}

function normalizarMotivo(motivo: string | null): string | null {
  const limpio = motivo?.trim();
  return limpio ? limpio : null;
}
