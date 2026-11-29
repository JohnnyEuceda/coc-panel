import type { Plantel, DatosPlantel } from '../../coc-panel.domain/planteles/Plantel';

export interface RepositorioPlanteles {
  listar(): Promise<Plantel[]>;
  crear(datos: DatosPlantel): Promise<number>;
  actualizar(id: number, datos: DatosPlantel): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}
