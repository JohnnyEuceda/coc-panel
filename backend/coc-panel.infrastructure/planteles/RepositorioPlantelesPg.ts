import type { BaseDeDatos, Consultor } from '../persistencia/BaseDeDatos';
import type { DatosPlantel, Plantel, RolEnProceso } from '../../coc-panel.domain/planteles/Plantel';
import type { RepositorioPlanteles } from '../../coc-panel.applications/planteles/contratos';

async function reemplazarRoles(tx: Consultor, id: number, roles: readonly RolEnProceso[]): Promise<void> {
  await tx.consultar('DELETE FROM ubicacion_proceso WHERE ubicacion_id = $1', [id]);
  await tx.consultar(
    `INSERT INTO ubicacion_proceso (ubicacion_id, proceso_id, rol)
     SELECT $1, r.proceso_id, r.rol FROM unnest($2::int[], $3::text[]) AS r (proceso_id, rol)`,
    [id, roles.map((r) => r.procesoId), roles.map((r) => r.rol)],
  );
}

const parametros = (d: DatosPlantel) => [
  d.nombre,
  d.tipoPlantelId,
  d.latitud,
  d.longitud,
  d.enlaceMapa,
  d.comentarios,
  d.activo,
];

/** Tabla "ubicacion" en la base; en la interfaz se le llama plantel. */
export class RepositorioPlantelesPg implements RepositorioPlanteles {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Plantel[]> {
    return this.db.consultar<Plantel>(`
      SELECT u.id, u.nombre, u.activo, u.latitud, u.longitud,
             u.enlace_mapa AS "enlaceMapa", u.comentarios,
             CASE WHEN t.id IS NULL THEN NULL ELSE json_build_object('id', t.id, 'nombre', t.nombre) END AS tipo,
             COALESCE((SELECT json_agg(json_build_object('procesoId', up.proceso_id, 'rol', up.rol)
                                       ORDER BY up.proceso_id, up.rol)
                       FROM ubicacion_proceso up WHERE up.ubicacion_id = u.id), '[]') AS roles
      FROM ubicacion u
      LEFT JOIN tipo_ubicacion t ON t.id = u.tipo_ubicacion_id
      ORDER BY u.nombre`);
  }

  crear(d: DatosPlantel): Promise<number> {
    return this.db.transaccion(async (tx) => {
      const [fila] = await tx.consultar<{ id: number }>(
        `INSERT INTO ubicacion (nombre, tipo_ubicacion_id, latitud, longitud, enlace_mapa, comentarios, activo)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        parametros(d),
      );
      await reemplazarRoles(tx, fila!.id, d.roles);
      return fila!.id;
    });
  }

  actualizar(id: number, d: DatosPlantel): Promise<boolean> {
    return this.db.transaccion(async (tx) => {
      const filas = await tx.consultar(
        `UPDATE ubicacion
            SET nombre = $2, tipo_ubicacion_id = $3, latitud = $4, longitud = $5,
                enlace_mapa = $6, comentarios = $7, activo = $8
          WHERE id = $1 RETURNING id`,
        [id, ...parametros(d)],
      );
      if (filas.length === 0) return false;
      await reemplazarRoles(tx, id, d.roles);
      return true;
    });
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM ubicacion WHERE id = $1 RETURNING id', [id])).length > 0;
  }
}
