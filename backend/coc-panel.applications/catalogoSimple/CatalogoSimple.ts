import { z } from 'zod';
import { NoEncontrado } from '../../coc-panel.domain/comun/errores';
import { textoRequerido } from '../../coc-panel.domain/comun/validacion';

/**
 * "Catálogo simple": una tabla con solo id + nombre que el usuario puede editar
 * desde el mismo formulario donde la usa (tipos de plantel, tipos de unidad…).
 * Se reutiliza para no repetir el mismo CRUD en cada feature.
 */
export interface ElementoCatalogo {
  readonly id: number;
  readonly nombre: string;
  /** Cuántos registros lo usan (si > 0 no se puede borrar). */
  readonly enUso: number;
}

/** Contrato: lo implementa coc-panel.infrastructure. */
export interface RepositorioCatalogoSimple {
  listar(): Promise<ElementoCatalogo[]>;
  crear(nombre: string): Promise<number>;
  renombrar(id: number, nombre: string): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}

/** DTO de entrada: { nombre }. */
export const esquemaNombreCatalogo = z.object({ nombre: z.string() });

/** Casos de uso del catálogo simple. `etiqueta` se usa en los mensajes ("El tipo de plantel"). */
export class CasosCatalogoSimple {
  constructor(
    private readonly repositorio: RepositorioCatalogoSimple,
    private readonly etiqueta: string,
  ) {}

  listar(): Promise<ElementoCatalogo[]> {
    return this.repositorio.listar();
  }

  async crear(nombre: string): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(textoRequerido(nombre, this.etiqueta, 80)) };
  }

  async renombrar(id: number, nombre: string): Promise<void> {
    if (!(await this.repositorio.renombrar(id, textoRequerido(nombre, this.etiqueta, 80)))) {
      throw new NoEncontrado(`No existe ${this.etiqueta.toLowerCase()} ${id}.`);
    }
  }

  async eliminar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw new NoEncontrado(`No existe ${this.etiqueta.toLowerCase()} ${id}.`);
  }
}
