import type { Unidad, AccesoGps, DatosUnidad } from '../../coc-panel.domain/unidades/Unidad';

export interface RepositorioUnidades {
  listar(): Promise<Unidad[]>;
  /** Acceso GPS (con la contraseña descifrada); null si la unidad no existe. */
  obtenerAccesoGps(id: number): Promise<AccesoGps | null>;
  crear(datos: DatosUnidad): Promise<number>;
  actualizar(id: number, datos: DatosUnidad): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
  /** Empresa de la unidad; null si no existe. */
  empresaDe(id: number): Promise<number | null>;
  cambiarActivo(id: number, activo: boolean): Promise<boolean>;
}

/** Puerto propio para no depender del slice de empresas. */
export interface ConsultaEmpresasUnidad {
  procesosDe(empresaId: number): Promise<number[] | null>;
  /** true si la empresa existe y está activa. */
  estaActiva(empresaId: number): Promise<boolean>;
}
