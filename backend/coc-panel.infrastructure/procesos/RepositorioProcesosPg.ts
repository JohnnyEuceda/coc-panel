import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import type { DatosProceso, Proceso } from '../../coc-panel.domain/procesos/Proceso';
import type { RepositorioProcesos } from '../../coc-panel.applications/procesos/contratos';

export class RepositorioProcesosPg implements RepositorioProcesos {
  constructor(private readonly db: BaseDeDatos) {}

  listar(incluirInactivos: boolean): Promise<Proceso[]> {
    return this.db.consultar<Proceso>(
      `SELECT id, codigo, nombre, color, activo, orden
       FROM proceso
       WHERE activo OR $1
       ORDER BY orden, nombre`,
      [incluirInactivos],
    );
  }

  async crear(d: DatosProceso): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO proceso (nombre, color, activo, orden)
       VALUES ($1, $2, $3, (SELECT COALESCE(MAX(orden), 0) + 10 FROM proceso))
       RETURNING id`,
      [d.nombre, d.color, d.activo],
    );
    return fila!.id;
  }

  async actualizar(id: number, d: DatosProceso): Promise<boolean> {
    const filas = await this.db.consultar(
      'UPDATE proceso SET nombre = $2, color = $3, activo = $4 WHERE id = $1 RETURNING id',
      [id, d.nombre, d.color, d.activo],
    );
    return filas.length > 0;
  }

  async eliminar(id: number): Promise<boolean> {
    // Las reglas de umbral, pestañas y autorizaciones se borran en cascada;
    // si hay viajes o unidades, la llave foránea lo impide (→ Conflicto).
    const filas = await this.db.consultar('DELETE FROM proceso WHERE id = $1 RETURNING id', [id]);
    return filas.length > 0;
  }
}
