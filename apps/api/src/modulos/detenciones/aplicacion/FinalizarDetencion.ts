import { NoEncontrado } from '../../../shared/dominio/errores';
import type { Reloj } from '../../../shared/dominio/Reloj';
import type { RepositorioDetenciones } from '../dominio/puertos';

/** Caso de uso: la unidad reanudó la marcha; se cierra la detención. */
export class FinalizarDetencion {
  constructor(
    private readonly detenciones: RepositorioDetenciones,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: number, motivo: string | null): Promise<{ minutos: number }> {
    const detencion = await this.detenciones.obtener(id);
    if (!detencion) throw new NoEncontrado(`No existe la detención ${id}.`);

    const ahora = this.reloj.ahora();
    const finalizada = detencion.finalizar(ahora, motivo);
    await this.detenciones.guardarFin(finalizada);
    return { minutos: finalizada.minutosTranscurridos(ahora) };
  }
}
