import type { BaseDeDatos, Consultor } from '../persistencia/BaseDeDatos';
import type { DatosMotorista, Motorista, RegistroBloqueo } from '../../coc-panel.domain/motoristas/Motorista';
import type { ConsultaEmpresas, RepositorioMotoristas } from '../../coc-panel.applications/motoristas/contratos';

async function reemplazarProcesos(tx: Consultor, id: number, procesoIds: readonly number[]): Promise<void> {
  await tx.consultar('DELETE FROM motorista_proceso WHERE motorista_id = $1', [id]);
  await tx.consultar('INSERT INTO motorista_proceso (motorista_id, proceso_id) SELECT $1, unnest($2::int[])', [
    id,
    procesoIds,
  ]);
}

export class RepositorioMotoristasPg implements RepositorioMotoristas {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Motorista[]> {
    return this.db.consultar<Motorista>(`
      SELECT m.id, m.nombre1, m.nombre2, m.apellido1, m.apellido2,
             m.nombre_completo AS "nombreCompleto", m.dni, m.telefono, m.activo, m.comentarios,
             json_build_object('id', e.id, 'nombre', e.nombre) AS empresa,
             COALESCE((SELECT array_agg(mp.proceso_id ORDER BY mp.proceso_id)
                       FROM motorista_proceso mp WHERE mp.motorista_id = m.id), '{}') AS "procesoIds",
             (SELECT json_build_object('id', b.id, 'motivo', b.motivo, 'bloqueadoEn', b.bloqueado_en)
              FROM motorista_bloqueo b
              WHERE b.motorista_id = m.id AND b.levantado_en IS NULL) AS bloqueo
      FROM motorista m
      JOIN empresa e ON e.id = m.empresa_id
      ORDER BY m.nombre_completo`);
  }
  async empresaDe(id: number): Promise<number | null> {
    const [fila] = await this.db.consultar<{ empresa_id: number }>('SELECT empresa_id FROM motorista WHERE id = $1', [id]);
    return fila ? fila.empresa_id : null;
  }

  async cambiarActivo(id: number, activo: boolean): Promise<boolean> {
    return (await this.db.consultar('UPDATE motorista SET activo = $2 WHERE id = $1 RETURNING id', [id, activo])).length > 0;
  }


  async existe(id: number): Promise<boolean> {
    return (await this.db.consultar('SELECT 1 FROM motorista WHERE id = $1', [id])).length > 0;
  }

  crear(d: DatosMotorista): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        `INSERT INTO motorista (nombre1, nombre2, apellido1, apellido2, dni, telefono, empresa_id, activo, comentarios)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [d.nombre1, d.nombre2, d.apellido1, d.apellido2, d.dni, d.telefono, d.empresaId, d.activo, d.comentarios],
      );
      await reemplazarProcesos(tx, fila!.id, d.procesoIds);
      return fila!.id;
    });
  }

  actualizar(id: number, d: DatosMotorista): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const filas = await tx.consultar(
        `UPDATE motorista
            SET nombre1 = $2, nombre2 = $3, apellido1 = $4, apellido2 = $5,
                dni = $6, telefono = $7, empresa_id = $8, activo = $9, comentarios = $10
          WHERE id = $1 RETURNING id`,
        [id, d.nombre1, d.nombre2, d.apellido1, d.apellido2, d.dni, d.telefono, d.empresaId, d.activo, d.comentarios],
      );
      if (filas.length === 0) return false;
      await reemplazarProcesos(tx, id, d.procesoIds);
      return true;
    });
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM motorista WHERE id = $1 RETURNING id', [id])).length > 0;
  }

  async tieneBloqueoAbierto(id: number): Promise<boolean> {
    const filas = await this.db.consultar(
      'SELECT 1 FROM motorista_bloqueo WHERE motorista_id = $1 AND levantado_en IS NULL',
      [id],
    );
    return filas.length > 0;
  }

  async bloquear(id: number, motivo: string, en: Date): Promise<void> {
    await this.db.consultar(
      'INSERT INTO motorista_bloqueo (motorista_id, motivo, bloqueado_en) VALUES ($1, $2, $3)',
      [id, motivo, en],
    );
  }

  async levantarBloqueo(id: number, nota: string | null, en: Date): Promise<void> {
    await this.db.consultar(
      `UPDATE motorista_bloqueo
          SET levantado_en = GREATEST($3, bloqueado_en), nota_levantamiento = $2
        WHERE motorista_id = $1 AND levantado_en IS NULL`,
      [id, nota, en],
    );
  }

  historialBloqueos(id: number): Promise<RegistroBloqueo[]> {
    return this.db.consultar<RegistroBloqueo>(
      `SELECT id, motivo, bloqueado_en AS "bloqueadoEn", levantado_en AS "levantadoEn",
              nota_levantamiento AS "notaLevantamiento"
       FROM motorista_bloqueo WHERE motorista_id = $1 ORDER BY bloqueado_en DESC`,
      [id],
    );
  }
}

export class ConsultaEmpresasPg implements ConsultaEmpresas {
  constructor(private readonly db: BaseDeDatos) {}

  async estaActiva(empresaId: number): Promise<boolean> {
    const [fila] = await this.db.consultar<{ activo: boolean }>('SELECT activo FROM empresa WHERE id = $1', [empresaId]);
    return fila?.activo === true;
  }

  async procesosDe(empresaId: number): Promise<number[] | null> {
    const [fila] = await this.db.consultar<{ procesos: number[] }>(
      `SELECT COALESCE((SELECT array_agg(proceso_id) FROM empresa_proceso WHERE empresa_id = e.id), '{}') AS procesos
       FROM empresa e WHERE e.id = $1`,
      [empresaId],
    );
    return fila ? fila.procesos : null;
  }
}
