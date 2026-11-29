import { completarHoras, type Estadisticas } from '../../coc-panel.domain/estadisticas/Estadisticas';
import type { FiltroEstadisticas, RepositorioEstadisticas } from './contratos';

/** Arma el tablero de estadísticas consultando todo en paralelo. */
export class ObtenerEstadisticas {
  constructor(private readonly repo: RepositorioEstadisticas) {}

  async ejecutar(f: FiltroEstadisticas): Promise<Estadisticas> {
    const [conteos, resumen, porProceso, porHora, tops] = await Promise.all([
      this.repo.conteos(f.mio),
      this.repo.resumen(f),
      this.repo.porProceso(f),
      this.repo.porHora(f),
      this.repo.tops(f),
    ]);
    return { periodo: f.periodo, conteos, resumen, porProceso, porHora: completarHoras(porHora), tops };
  }
}
