import { validarUmbrales, type Umbral, type UmbralConfigurado } from '../../coc-panel.domain/detenciones/Umbral';
import type { RepositorioUmbrales } from './contratos';

export class ListarUmbrales {
  constructor(private readonly repositorio: RepositorioUmbrales) {}

  ejecutar(): Promise<UmbralConfigurado[]> {
    return this.repositorio.listar();
  }
}

/**
 * Reemplaza los umbrales de una regla. Para un proceso, enviar una lista
 * vacía elimina su regla propia y vuelve a usar la global.
 */
export class ReemplazarUmbrales {
  constructor(private readonly repositorio: RepositorioUmbrales) {}

  async ejecutar(procesoId: number | null, umbrales: readonly Umbral[]): Promise<UmbralConfigurado[]> {
    const validos = validarUmbrales(umbrales, procesoId === null);
    await this.repositorio.reemplazar(procesoId, validos);
    return this.repositorio.listar();
  }
}
