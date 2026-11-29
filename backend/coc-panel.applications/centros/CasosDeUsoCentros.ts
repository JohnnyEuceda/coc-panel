import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { normalizarCentro, UMBRALES_INICIALES, type Centro, type DatosCentro } from '../../coc-panel.domain/centros/Centro';
import type { RepositorioCentros } from './contratos';

/**
 * Centros de monitoreo (exclusivo del usuario global). Un centro nuevo nace
 * con los umbrales de detención por defecto; sus catálogos empiezan vacíos.
 */
export class GestionarCentros {
  constructor(private readonly repo: RepositorioCentros) {}

  listar(): Promise<Centro[]> {
    return this.repo.listar();
  }

  async crear(datos: DatosCentro): Promise<{ id: number }> {
    return { id: await this.repo.crear(normalizarCentro(datos), UMBRALES_INICIALES) };
  }

  async actualizar(id: number, entrada: DatosCentro): Promise<void> {
    const datos = normalizarCentro(entrada);
    if (!(await this.repo.actualizar(id, datos))) throw new NoEncontrado(`No existe el centro ${id}.`);
    // Centro desactivado: sus usuarios pierden la sesión al instante.
    if (!datos.activo) await this.repo.cerrarSesionesDelCentro(id);
  }
}
