import type { BaseDeDatos } from '../../../shared/infraestructura/db/BaseDeDatos';
import type {
  ConsultaEmpresasUnidad,
  DatosUnidad,
  RepositorioUnidades,
  TipoUnidad,
  Unidad,
} from '../dominio/Unidad';

export class RepositorioUnidadesPg implements RepositorioUnidades {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Unidad[]> {
    return this.db.consultar<Unidad>(`
      SELECT u.id, u.placa, u.numero_registro AS registro, u.activo,
             json_build_object('id', t.id, 'nombre', t.nombre) AS tipo,
             json_build_object('id', e.id, 'nombre', e.nombre) AS empresa,
             json_build_object('id', p.id, 'nombre', p.nombre, 'color', p.color) AS proceso
      FROM unidad u
      JOIN tipo_unidad t ON t.id = u.tipo_unidad_id
      JOIN empresa e     ON e.id = u.empresa_id
      JOIN proceso p     ON p.id = u.proceso_id
      ORDER BY u.placa`);
  }

  listarTipos(): Promise<TipoUnidad[]> {
    return this.db.consultar<TipoUnidad>('SELECT id, nombre FROM tipo_unidad ORDER BY nombre');
  }

  async crear(d: DatosUnidad): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO unidad (placa, numero_registro, tipo_unidad_id, empresa_id, proceso_id, activo)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [d.placa, d.registro, d.tipoUnidadId, d.empresaId, d.procesoId, d.activo],
    );
    return fila!.id;
  }

  async actualizar(id: number, d: DatosUnidad): Promise<boolean> {
    const filas = await this.db.consultar(
      `UPDATE unidad
          SET placa = $2, numero_registro = $3, tipo_unidad_id = $4, empresa_id = $5, proceso_id = $6, activo = $7
        WHERE id = $1 RETURNING id`,
      [id, d.placa, d.registro, d.tipoUnidadId, d.empresaId, d.procesoId, d.activo],
    );
    return filas.length > 0;
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM unidad WHERE id = $1 RETURNING id', [id])).length > 0;
  }
}

export class ConsultaEmpresasUnidadPg implements ConsultaEmpresasUnidad {
  constructor(private readonly db: BaseDeDatos) {}

  async procesosDe(empresaId: number): Promise<number[] | null> {
    const [fila] = await this.db.consultar<{ procesos: number[] }>(
      `SELECT COALESCE((SELECT array_agg(proceso_id) FROM empresa_proceso WHERE empresa_id = e.id), '{}') AS procesos
       FROM empresa e WHERE e.id = $1`,
      [empresaId],
    );
    return fila ? fila.procesos : null;
  }
}
