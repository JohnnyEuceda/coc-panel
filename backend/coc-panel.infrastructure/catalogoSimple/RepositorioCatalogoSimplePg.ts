import type {
  ElementoCatalogo,
  RepositorioCatalogoSimple,
} from '../../coc-panel.applications/catalogoSimple/CatalogoSimple';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';

/** Tablas permitidas (nombres fijos en código, nunca vienen del usuario). */
export interface DefinicionTabla {
  readonly tabla: 'tipo_ubicacion' | 'tipo_unidad';
  /** Tabla y columna que lo referencian, para contar el uso. */
  readonly tablaUso: 'ubicacion' | 'unidad';
  readonly columnaUso: 'tipo_ubicacion_id' | 'tipo_unidad_id';
}

export class RepositorioCatalogoSimplePg implements RepositorioCatalogoSimple {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly def: DefinicionTabla,
  ) {}

  listar(): Promise<ElementoCatalogo[]> {
    const { tabla, tablaUso, columnaUso } = this.def;
    return this.db.consultar<ElementoCatalogo>(
      `SELECT t.id, t.nombre, (SELECT count(*)::int FROM ${tablaUso} x WHERE x.${columnaUso} = t.id) AS "enUso"
       FROM ${tabla} t ORDER BY t.nombre`,
    );
  }

  async crear(nombre: string): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO ${this.def.tabla} (nombre) VALUES ($1) RETURNING id`,
      [nombre],
    );
    return fila!.id;
  }

  async renombrar(id: number, nombre: string): Promise<boolean> {
    const filas = await this.db.consultar(`UPDATE ${this.def.tabla} SET nombre = $2 WHERE id = $1 RETURNING id`, [id, nombre]);
    return filas.length > 0;
  }

  async eliminar(id: number): Promise<boolean> {
    // Si está en uso, la llave foránea lo impide (→ Conflicto con mensaje claro).
    const filas = await this.db.consultar(`DELETE FROM ${this.def.tabla} WHERE id = $1 RETURNING id`, [id]);
    return filas.length > 0;
  }
}
