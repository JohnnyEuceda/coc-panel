import { TOLERANCIA_LATIDO_MIN, type MonitorDeViaje } from '../../coc-panel.domain/monitoreo/Monitoreo';
import type { RepositorioMonitoreo } from './contratos';

export class RegistrarLatido {
  constructor(private readonly repo: RepositorioMonitoreo) {}

  async ejecutar(procesoIds: readonly number[]): Promise<void> {
    const unicos = [...new Set(procesoIds)];
    if (unicos.length > 0) await this.repo.registrarLatido(unicos, TOLERANCIA_LATIDO_MIN);
  }
}

export class ConsultarMonitoresDeViaje {
  constructor(private readonly repo: RepositorioMonitoreo) {}

  ejecutar(viajeId: number): Promise<MonitorDeViaje[]> {
    return this.repo.monitoresDeViaje(viajeId);
  }
}
