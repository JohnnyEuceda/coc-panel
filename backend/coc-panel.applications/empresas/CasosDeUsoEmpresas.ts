import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { normalizarEmpresa, validarProcesosEnUso, type DatosEmpresa, type Empresa } from '../../coc-panel.domain/empresas/Empresa';
import { type RepositorioEmpresas } from './contratos';

const noExiste = (id: number) => new NoEncontrado(`No existe la empresa ${id}.`);

export class ListarEmpresas {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  ejecutar(): Promise<Empresa[]> {
    return this.repositorio.listar();
  }
}

export class CrearEmpresa {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  async ejecutar(datos: DatosEmpresa): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(normalizarEmpresa(datos)) };
  }
}

export class ActualizarEmpresa {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  async ejecutar(id: number, datos: DatosEmpresa): Promise<void> {
    const limpios = normalizarEmpresa(datos);
    validarProcesosEnUso(limpios.procesoIds, await this.repositorio.procesosEnUso(id));
    if (!(await this.repositorio.actualizar(id, limpios))) throw noExiste(id);
  }
}

export class EliminarEmpresa {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
