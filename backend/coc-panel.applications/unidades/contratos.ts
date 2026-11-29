import type { Unidad, AccesoGps, DatosUnidad } from '../../coc-panel.domain/unidades/Unidad';

export interface RepositorioUnidades {
  listar(): Promise<Unidad[]>;
  /** Acceso GPS (con la contraseña descifrada); null si la unidad no existe. */
  obtenerAccesoGps(id: number): Promise<AccesoGps | null>;
  crear(datos: DatosUnidad): Promise<number>;
  actualizar(id: number, datos: DatosUnidad): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}

/** Puerto propio para no depender del slice de empresas. */
export interface ConsultaEmpresasUnidad {
  procesosDe(empresaId: number): Promise<number[] | null>;
}
