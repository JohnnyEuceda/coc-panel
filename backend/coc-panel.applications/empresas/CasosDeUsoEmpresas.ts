import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { debeDesactivarDependientes } from '../../coc-panel.domain/comun/dependenciaEmpresa';
import { normalizarEmpresa, validarProcesosEnUso, type DatosEmpresa, type DependientesDesactivados, type Empresa } from '../../coc-panel.domain/empresas/Empresa';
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

/**
 * Si la empresa pasa de activa a inactiva, sus motoristas y unidades quedan
 * inactivos. Al reactivarla, NO se reactivan solos (se activan a mano).
 */
export class ActualizarEmpresa {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  async ejecutar(id: number, datos: DatosEmpresa): Promise<DependientesDesactivados> {
    const limpios = normalizarEmpresa(datos);
    const activaAntes = await this.repositorio.estaActiva(id);
    if (activaAntes === null) throw noExiste(id);
    validarProcesosEnUso(limpios.procesoIds, await this.repositorio.procesosEnUso(id));
    const desactivar = debeDesactivarDependientes(activaAntes, limpios.activo);
    const resultado = await this.repositorio.actualizar(id, limpios, desactivar);
    if (!resultado) throw noExiste(id);
    return resultado;
  }
}

export class EliminarEmpresa {
  constructor(private readonly repositorio: RepositorioEmpresas) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
