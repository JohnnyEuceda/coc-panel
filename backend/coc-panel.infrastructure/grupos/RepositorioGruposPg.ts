import type { BaseDeDatos, Consultor } from '../persistencia/BaseDeDatos';
import type { Grupo } from '../../coc-panel.domain/grupos/Grupo';
import type { RepositorioGrupos } from '../../coc-panel.applications/grupos/contratos';

const SQL_GRUPOS = `
  SELECT g.id, g.nombre, g.orden,
         COALESCE(array_agg(gp.proceso_id ORDER BY gp.proceso_id) FILTER (WHERE gp.proceso_id IS NOT NULL), '{}') AS "procesoIds"
  FROM grupo g
  LEFT JOIN grupo_proceso gp ON gp.grupo_id = g.id`;

async function reemplazarProcesos(tx: Consultor, id: number, procesoIds: readonly number[]): Promise<void> {
  await tx.consultar('DELETE FROM grupo_proceso WHERE grupo_id = $1', [id]);
  if (procesoIds.length > 0) {
    await tx.consultar(
      'INSERT INTO grupo_proceso (grupo_id, proceso_id) SELECT $1, unnest($2::int[])',
      [id, procesoIds],
    );
  }
}

export class RepositorioGruposPg implements RepositorioGrupos {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Grupo[]> {
    return this.db.consultar<Grupo>(`${SQL_GRUPOS} GROUP BY g.id ORDER BY g.orden, g.id`);
  }

  async obtener(id: number): Promise<Grupo | null> {
    const [fila] = await this.db.consultar<Grupo>(`${SQL_GRUPOS} WHERE g.id = $1 GROUP BY g.id`, [id]);
    return fila ?? null;
  }

  crear(nombre: string, procesoIds: readonly number[]): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        `INSERT INTO grupo (nombre, orden)
         VALUES ($1, (SELECT COALESCE(MAX(orden), 0) + 1 FROM grupo)) RETURNING id`,
        [nombre],
      );
      await reemplazarProcesos(tx, fila!.id, procesoIds);
      return fila!.id;
    });
  }

  async renombrar(id: number, nombre: string): Promise<boolean> {
    const filas = await this.db.consultar('UPDATE grupo SET nombre = $2 WHERE id = $1 RETURNING id', [id, nombre]);
    return filas.length > 0;
  }

  asignarProcesos(id: number, procesoIds: readonly number[]): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const existe = await tx.consultar('SELECT 1 FROM grupo WHERE id = $1 FOR UPDATE', [id]);
      if (existe.length === 0) return false;
      await reemplazarProcesos(tx, id, procesoIds);
      return true;
    });
  }

  async eliminar(id: number): Promise<boolean> {
    const filas = await this.db.consultar('DELETE FROM grupo WHERE id = $1 RETURNING id', [id]);
    return filas.length > 0;
  }
}
