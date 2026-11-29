import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { NoEncontrado } from '../dominio/errores';
import { textoRequerido } from '../dominio/validacion';
import type { BaseDeDatos } from '../infraestructura/db/BaseDeDatos';
import { esquemaParametroId } from '../http/esquemas';

/**
 * "Catálogo simple": una tabla con solo id + nombre que el usuario puede editar
 * desde el mismo formulario donde la usa (tipos de plantel, tipos de unidad…).
 * Se reutiliza para no repetir el mismo CRUD en cada slice.
 */
export interface ElementoCatalogo {
  readonly id: number;
  readonly nombre: string;
  /** Cuántos registros lo usan (si > 0 no se puede borrar). */
  readonly enUso: number;
}

export interface RepositorioCatalogoSimple {
  listar(): Promise<ElementoCatalogo[]>;
  crear(nombre: string): Promise<number>;
  renombrar(id: number, nombre: string): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}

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

/** Registra GET / POST / PUT :id / DELETE :id bajo `ruta`. */
export function registrarRutasCatalogoSimple(app: FastifyInstance, ruta: string, casos: CasosCatalogoSimple): void {
  const esquemaNombre = z.object({ nombre: z.string() });

  app.get(ruta, async () => casos.listar());

  app.post(ruta, async (request, reply) =>
    reply.status(201).send(await casos.crear(esquemaNombre.parse(request.body).nombre)),
  );

  app.put(`${ruta}/:id`, async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    await casos.renombrar(id, esquemaNombre.parse(request.body).nombre);
    return reply.status(204).send();
  });

  app.delete(`${ruta}/:id`, async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    await casos.eliminar(id);
    return reply.status(204).send();
  });
}
