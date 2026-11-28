import type { BaseDeDatos } from '../../../shared/infraestructura/db/BaseDeDatos';
import type {
  IncluirEnOpciones,
  OpcionesViaje,
  OpcionMotorista,
  OpcionPlantel,
  OpcionUnidad,
  RepositorioCatalogos,
} from '../dominio/Catalogos';

export class RepositorioCatalogosPg implements RepositorioCatalogos {
  constructor(private readonly db: BaseDeDatos) {}

  async opcionesViaje(procesoId: number, incluir: IncluirEnOpciones): Promise<OpcionesViaje> {
    const plantel = (rol: 'ORIGEN' | 'DESTINO', extra: number | undefined) =>
      this.db.consultar<OpcionPlantel>(
        `SELECT u.id, u.nombre
         FROM ubicacion u
         WHERE (u.activo AND EXISTS (SELECT 1 FROM ubicacion_proceso up
                                     WHERE up.ubicacion_id = u.id AND up.proceso_id = $1 AND up.rol = $2))
            OR u.id = $3
         ORDER BY u.nombre`,
        [procesoId, rol, extra ?? 0],
      );

    const [motoristas, unidades, origenes, destinos] = await Promise.all([
      this.db.consultar<OpcionMotorista>(
        `SELECT m.id, m.nombre_completo AS nombre, m.telefono, e.id AS "empresaId", e.nombre AS empresa
         FROM motorista m
         JOIN empresa e ON e.id = m.empresa_id
         WHERE (m.activo
                AND EXISTS (SELECT 1 FROM motorista_proceso mp WHERE mp.motorista_id = m.id AND mp.proceso_id = $1)
                AND NOT EXISTS (SELECT 1 FROM motorista_bloqueo b WHERE b.motorista_id = m.id AND b.levantado_en IS NULL))
            OR m.id = $2
         ORDER BY m.nombre_completo`,
        [procesoId, incluir.motoristaId ?? 0],
      ),
      this.db.consultar<OpcionUnidad>(
        `SELECT u.id, u.placa, u.numero_registro AS registro, t.nombre AS tipo,
                e.id AS "empresaId", e.nombre AS empresa
         FROM unidad u
         JOIN tipo_unidad t ON t.id = u.tipo_unidad_id
         JOIN empresa e     ON e.id = u.empresa_id
         WHERE (u.activo AND u.proceso_id = $1) OR u.id = $2
         ORDER BY u.placa`,
        [procesoId, incluir.unidadId ?? 0],
      ),
      plantel('ORIGEN', incluir.origenId),
      plantel('DESTINO', incluir.destinoId),
    ]);

    return { motoristas, unidades, origenes, destinos };
  }
}
