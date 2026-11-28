import { NoEncontrado } from '../../../shared/dominio/errores';
import {
  normalizarUnidad,
  validarProcesoDeEmpresa,
  type ConsultaEmpresasUnidad,
  type DatosUnidad,
  type RepositorioUnidades,
  type TipoUnidad,
  type Unidad,
} from '../dominio/Unidad';

const noExiste = (id: number) => new NoEncontrado(`No existe la unidad ${id}.`);

export class ListarUnidades {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  ejecutar(): Promise<Unidad[]> {
    return this.repositorio.listar();
  }
}

export class ListarTiposUnidad {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  ejecutar(): Promise<TipoUnidad[]> {
    return this.repositorio.listarTipos();
  }
}

abstract class GuardarUnidadBase {
  constructor(
    protected readonly repositorio: RepositorioUnidades,
    private readonly empresas: ConsultaEmpresasUnidad,
  ) {}

  protected async validar(datos: DatosUnidad): Promise<DatosUnidad> {
    const limpios = normalizarUnidad(datos);
    validarProcesoDeEmpresa(limpios.procesoId, await this.empresas.procesosDe(limpios.empresaId));
    return limpios;
  }
}

export class CrearUnidad extends GuardarUnidadBase {
  async ejecutar(datos: DatosUnidad): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(await this.validar(datos)) };
  }
}

export class ActualizarUnidad extends GuardarUnidadBase {
  async ejecutar(id: number, datos: DatosUnidad): Promise<void> {
    if (!(await this.repositorio.actualizar(id, await this.validar(datos)))) throw noExiste(id);
  }
}

export class EliminarUnidad {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
