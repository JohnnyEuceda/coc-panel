import type { DatosProceso, Proceso } from '../../coc-panel.domain/procesos/Proceso';

/** Puerto de salida: el dominio define qué necesita; la infraestructura lo implementa. */
export interface RepositorioProcesos {
  listar(incluirInactivos: boolean): Promise<Proceso[]>;
  crear(datos: DatosProceso): Promise<number>;
  /** false si no existe. */
  actualizar(id: number, datos: DatosProceso): Promise<boolean>;
  /** false si no existe. */
  eliminar(id: number): Promise<boolean>;
}
