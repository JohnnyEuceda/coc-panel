import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { normalizarPlantel, type DatosPlantel, type Plantel } from '../../coc-panel.domain/planteles/Plantel';
import { type RepositorioPlanteles } from './contratos';

const noExiste = (id: number) => new NoEncontrado(`No existe el plantel ${id}.`);

export class ListarPlanteles {
  constructor(private readonly repositorio: RepositorioPlanteles) {}

  ejecutar(): Promise<Plantel[]> {
    return this.repositorio.listar();
  }
}

export class CrearPlantel {
  constructor(private readonly repositorio: RepositorioPlanteles) {}

  async ejecutar(datos: DatosPlantel): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(normalizarPlantel(datos)) };
  }
}

export class ActualizarPlantel {
  constructor(private readonly repositorio: RepositorioPlanteles) {}

  async ejecutar(id: number, datos: DatosPlantel): Promise<void> {
    if (!(await this.repositorio.actualizar(id, normalizarPlantel(datos)))) throw noExiste(id);
  }
}

export class EliminarPlantel {
  constructor(private readonly repositorio: RepositorioPlanteles) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
