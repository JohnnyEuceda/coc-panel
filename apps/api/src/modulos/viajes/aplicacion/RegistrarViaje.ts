import type { Reloj } from '../../../shared/dominio/Reloj';
import { validarNuevoViaje, type NuevoViaje } from '../dominio/Viaje';
import type { RepositorioViajes } from '../dominio/RepositorioViajes';

export class RegistrarViaje {
  constructor(
    private readonly repositorio: RepositorioViajes,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(viaje: NuevoViaje): Promise<{ id: number }> {
    validarNuevoViaje(viaje, this.reloj.ahora());
    const id = await this.repositorio.registrar(viaje);
    return { id };
  }
}
