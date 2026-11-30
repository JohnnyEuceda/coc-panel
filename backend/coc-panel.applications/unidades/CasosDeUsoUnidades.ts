import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { normalizarUnidad, validarProcesoDeEmpresa, type AccesoGps, type DatosUnidad, type Unidad } from '../../coc-panel.domain/unidades/Unidad';
import { validarActivoConEmpresa } from '../../coc-panel.domain/comun/dependenciaEmpresa';
import { type ConsultaEmpresasUnidad, type RepositorioUnidades } from './contratos';

const noExiste = (id: number) => new NoEncontrado(`No existe la unidad ${id}.`);

export class ListarUnidades {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  ejecutar(): Promise<Unidad[]> {
    return this.repositorio.listar();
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
    validarActivoConEmpresa(limpios.activo, await this.empresas.estaActiva(limpios.empresaId), 'La unidad');
    return limpios;
  }
}

/** Activar / desactivar una unidad (p. ej. tras reactivar su empresa). */
export class CambiarEstadoUnidad {
  constructor(
    private readonly repositorio: RepositorioUnidades,
    private readonly empresas: ConsultaEmpresasUnidad,
  ) {}

  async ejecutar(id: number, activo: boolean): Promise<void> {
    const empresaId = await this.repositorio.empresaDe(id);
    if (empresaId === null) throw noExiste(id);
    validarActivoConEmpresa(activo, await this.empresas.estaActiva(empresaId), 'La unidad');
    if (!(await this.repositorio.cambiarActivo(id, activo))) throw noExiste(id);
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

/** Datos de acceso GPS de una unidad, para el formulario de edición (no van en el listado). */
export class ObtenerAccesoGpsUnidad {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  async ejecutar(id: number): Promise<AccesoGps> {
    const acceso = await this.repositorio.obtenerAccesoGps(id);
    if (!acceso) throw noExiste(id);
    return acceso;
  }
}

export class EliminarUnidad {
  constructor(private readonly repositorio: RepositorioUnidades) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
