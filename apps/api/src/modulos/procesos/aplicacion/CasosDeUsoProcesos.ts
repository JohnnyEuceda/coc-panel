import { NoEncontrado } from '../../../shared/dominio/errores';
import { normalizarProceso, type DatosProceso, type Proceso } from '../dominio/Proceso';
import type { RepositorioProcesos } from '../dominio/RepositorioProcesos';

export class ListarProcesos {
  constructor(private readonly repositorio: RepositorioProcesos) {}

  ejecutar(incluirInactivos = false): Promise<Proceso[]> {
    return this.repositorio.listar(incluirInactivos);
  }
}

export class CrearProceso {
  constructor(private readonly repositorio: RepositorioProcesos) {}

  async ejecutar(datos: DatosProceso): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(normalizarProceso(datos)) };
  }
}

export class ActualizarProceso {
  constructor(private readonly repositorio: RepositorioProcesos) {}

  async ejecutar(id: number, datos: DatosProceso): Promise<void> {
    if (!(await this.repositorio.actualizar(id, normalizarProceso(datos)))) {
      throw new NoEncontrado(`No existe el proceso ${id}.`);
    }
  }
}

/** Solo se puede borrar un proceso sin viajes ni unidades; si no, se desactiva. */
export class EliminarProceso {
  constructor(private readonly repositorio: RepositorioProcesos) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw new NoEncontrado(`No existe el proceso ${id}.`);
  }
}
