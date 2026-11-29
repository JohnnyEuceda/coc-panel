import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { idsUnicos } from '../../coc-panel.domain/comun/validacion';
import { normalizarNombreGrupo, type Grupo } from '../../coc-panel.domain/grupos/Grupo';
import { type RepositorioGrupos } from './contratos';

const noExiste = (id: number) => new NoEncontrado(`No existe el grupo ${id}.`);

export class ListarGrupos {
  constructor(private readonly repositorio: RepositorioGrupos) {}

  ejecutar(): Promise<Grupo[]> {
    return this.repositorio.listar();
  }
}

export class CrearGrupo {
  constructor(private readonly repositorio: RepositorioGrupos) {}

  async ejecutar(nombre: string, procesoIds: readonly number[]): Promise<Grupo> {
    const id = await this.repositorio.crear(normalizarNombreGrupo(nombre), idsUnicos(procesoIds));
    return (await this.repositorio.obtener(id))!;
  }
}

export class RenombrarGrupo {
  constructor(private readonly repositorio: RepositorioGrupos) {}

  async ejecutar(id: number, nombre: string): Promise<void> {
    if (!(await this.repositorio.renombrar(id, normalizarNombreGrupo(nombre)))) throw noExiste(id);
  }
}

/** Define qué procesos muestra la pestaña (la mecánica de chips). */
export class AsignarProcesosAGrupo {
  constructor(private readonly repositorio: RepositorioGrupos) {}

  async ejecutar(id: number, procesoIds: readonly number[]): Promise<void> {
    if (!(await this.repositorio.asignarProcesos(id, idsUnicos(procesoIds)))) throw noExiste(id);
  }
}

export class EliminarGrupo {
  constructor(private readonly repositorio: RepositorioGrupos) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}
