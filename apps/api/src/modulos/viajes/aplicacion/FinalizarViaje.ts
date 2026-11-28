import { NoEncontrado } from '../../../shared/dominio/errores';
import type { Reloj } from '../../../shared/dominio/Reloj';
import { validarPuedeFinalizar } from '../dominio/Viaje';
import type { RepositorioViajes } from '../dominio/RepositorioViajes';

export class FinalizarViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: number): Promise<void> {
    const estado = await this.repositorio.obtenerEstado(id);
    if (estado === null) throw new NoEncontrado(`No existe el viaje ${id}.`);
    validarPuedeFinalizar(estado);
    await this.repositorio.finalizar(id, this.reloj.ahora());
  }
}
