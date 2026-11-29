import type { Centro, DatosCentro } from '../../coc-panel.domain/centros/Centro';

/** Contrato: lo implementa coc-panel.infrastructure. */
export interface RepositorioCentros {
  listar(): Promise<Centro[]>;
  /** Crea el centro con sus umbrales iniciales, en una sola transacción. */
  crear(datos: DatosCentro, umbrales: readonly { minutos: number; mensaje: string }[]): Promise<number>;
  /** false si el centro no existe. */
  actualizar(id: number, datos: DatosCentro): Promise<boolean>;
  /** Cierra las sesiones de los usuarios del centro (no las del global). */
  cerrarSesionesDelCentro(id: number): Promise<void>;
}
