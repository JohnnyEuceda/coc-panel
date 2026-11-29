import type { BaseDeDatos, Consultor } from '../persistencia/BaseDeDatos';
import type { DatosEmpresa, Empresa, ProcesoEnUso } from '../../coc-panel.domain/empresas/Empresa';
import type { RepositorioEmpresas } from '../../coc-panel.applications/empresas/contratos';

async function reemplazarProcesos(tx: Consultor, id: number, procesoIds: readonly number[]): Promise<void> {
  await tx.consultar('DELETE FROM empresa_proceso WHERE empresa_id = $1', [id]);
  await tx.consultar('INSERT INTO empresa_proceso (empresa_id, proceso_id) SELECT $1, unnest($2::int[])', [
    id,
    procesoIds,
  ]);
}

export class RepositorioEmpresasPg implements RepositorioEmpresas {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Empresa[]> {
    return this.db.consultar<Empresa>(`
      SELECT e.id, e.nombre, e.comentarios, e.activo,
             COALESCE(array_agg(ep.proceso_id ORDER BY ep.proceso_id) FILTER (WHERE ep.proceso_id IS NOT NULL), '{}') AS "procesoIds"
      FROM empresa e
      LEFT JOIN empresa_proceso ep ON ep.empresa_id = e.id
      GROUP BY e.id
      ORDER BY e.nombre`);
  }

  crear(d: DatosEmpresa): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        'INSERT INTO empresa (nombre, comentarios, activo) VALUES ($1, $2, $3) RETURNING id',
        [d.nombre, d.comentarios, d.activo],
      );
      await reemplazarProcesos(tx, fila!.id, d.procesoIds);
      return fila!.id;
    });
  }

  actualizar(id: number, d: DatosEmpresa): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const filas = await tx.consultar(
        'UPDATE empresa SET nombre = $2, comentarios = $3, activo = $4 WHERE id = $1 RETURNING id',
        [id, d.nombre, d.comentarios, d.activo],
      );
      if (filas.length === 0) return false;
      await reemplazarProcesos(tx, id, d.procesoIds);
      return true;
    });
  }

  async eliminar(id: number): Promise<boolean> {
    const filas = await this.db.consultar('DELETE FROM empresa WHERE id = $1 RETURNING id', [id]);
    return filas.length > 0;
  }

  procesosEnUso(id: number): Promise<ProcesoEnUso[]> {
    return this.db.consultar<ProcesoEnUso>(
      `SELECT p.id AS "procesoId", p.nombre
       FROM proceso p
       WHERE p.id IN (
         SELECT proceso_id FROM unidad WHERE empresa_id = $1
         UNION
         SELECT mp.proceso_id FROM motorista_proceso mp JOIN motorista m ON m.id = mp.motorista_id WHERE m.empresa_id = $1
       )`,
      [id],
    );
  }
}
