import { sumarTotales, type RepositorioResumen, type Resumen } from '../dominio/Resumen';

/** Caso de uso: resumen global para las tarjetas del panel. */
export class ObtenerResumen {
  constructor(private readonly repositorio: RepositorioResumen) {}

  async ejecutar(): Promise<Resumen> {
    const porProceso = await this.repositorio.porProceso();
    return { porProceso, totales: sumarTotales(porProceso) };
  }
}
