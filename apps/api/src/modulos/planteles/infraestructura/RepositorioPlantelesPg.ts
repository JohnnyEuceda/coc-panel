import type { BaseDeDatos, Consultor } from '../../../shared/infraestructura/db/BaseDeDatos';
import type { DatosPlantel, Plantel, RepositorioPlanteles, RolEnProceso } from '../dominio/Plantel';

async function reemplazarRoles(tx: Consultor, id: number, roles: readonly RolEnProceso[]): Promise<void> {
  await tx.consultar('DELETE FROM ubicacion_proceso WHERE ubicacion_id = $1', [id]);
  await tx.consultar(
    `INSERT INTO ubicacion_proceso (ubicacion_id, proceso_id, rol)
     SELECT $1, r.proceso_id, r.rol FROM unnest($2::int[], $3::text[]) AS r (proceso_id, rol)`,
    [id, roles.map((r) => r.procesoId), roles.map((r) => r.rol)],
  );
}

/** Tabla "ubicacion" en la base; en la interfaz se le llama plantel. */
export class RepositorioPlantelesPg implements RepositorioPlanteles {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Plantel[]> {
    return this.db.consultar<Plantel>(`
      SELECT u.id, u.nombre, u.activo,
             COALESCE((SELECT json_agg(json_build_object('procesoId', up.proceso_id, 'rol', up.rol)
                                       ORDER BY up.proceso_id, up.rol)
                       FROM ubicacion_proceso up WHERE up.ubicacion_id = u.id), '[]') AS roles
      FROM ubicacion u
      ORDER BY u.nombre`);
  }

  crear(d: DatosPlantel): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        'INSERT INTO ubicacion (nombre, activo) VALUES ($1, $2) RETURNING id',
        [d.nombre, d.activo],
      );
      await reemplazarRoles(tx, fila!.id, d.roles);
      return fila!.id;
    });
  }

  actualizar(id: number, d: DatosPlantel): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const filas = await tx.consultar('UPDATE ubicacion SET nombre = $2, activo = $3 WHERE id = $1 RETURNING id', [
        id,
        d.nombre,
        d.activo,
      ]);
      if (filas.length === 0) return false;
      await reemplazarRoles(tx, id, d.roles);
      return true;
    });
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM ubicacion WHERE id = $1 RETURNING id', [id])).length > 0;
  }
}
