import type { BaseDeDatos } from '../../../shared/infraestructura/db/BaseDeDatos';
import type { EstadoViaje, FiltroViajes, NuevoViaje, ViajeDetalle } from '../dominio/Viaje';
import type { RepositorioViajes } from '../dominio/RepositorioViajes';

interface FilaViaje {
  id: number;
  estado: EstadoViaje;
  salida_en: Date;
  llegada_en: Date | null;
  observaciones: string | null;
  proceso_id: number;
  proceso_codigo: string;
  proceso_nombre: string;
  proceso_color: string;
  motorista_id: number;
  motorista_nombre: string;
  motorista_telefono: string | null;
  unidad_id: number;
  unidad_placa: string;
  unidad_tipo: string;
  proveedor_id: number;
  proveedor_nombre: string;
  origen_id: number;
  origen_nombre: string;
  destino_id: number;
  destino_nombre: string;
  detencion_id: number | null;
  detencion_inicio_en: Date | null;
  detencion_motivo: string | null;
}

/**
 * Nota: la consulta de lectura une la tabla "detencion" para mostrar el
 * cronómetro en el panel (modelo de lectura). Las ESCRITURAS de detenciones
 * viven en su propio slice.
 */
const SQL_LISTAR = `
  SELECT v.id, e.codigo AS estado, v.salida_en, v.llegada_en, v.observaciones,
         p.id  AS proceso_id,  p.codigo AS proceso_codigo, p.nombre AS proceso_nombre, p.color AS proceso_color,
         m.id  AS motorista_id, m.nombre AS motorista_nombre, m.telefono AS motorista_telefono,
         u.id  AS unidad_id,   u.placa AS unidad_placa, tu.nombre AS unidad_tipo,
         pr.id AS proveedor_id, pr.nombre AS proveedor_nombre,
         o.id  AS origen_id,   o.nombre AS origen_nombre,
         d.id  AS destino_id,  d.nombre AS destino_nombre,
         dt.id AS detencion_id, dt.inicio_en AS detencion_inicio_en, dt.motivo AS detencion_motivo
  FROM viaje v
  JOIN estado_viaje e  ON e.id  = v.estado_viaje_id
  JOIN proceso p       ON p.id  = v.proceso_id
  JOIN motorista m     ON m.id  = v.motorista_id
  JOIN unidad u        ON u.id  = v.unidad_id
  JOIN tipo_unidad tu  ON tu.id = u.tipo_unidad_id
  JOIN proveedor pr    ON pr.id = u.proveedor_id
  JOIN ubicacion o     ON o.id  = v.origen_id
  JOIN ubicacion d     ON d.id  = v.destino_id
  LEFT JOIN detencion dt ON dt.viaje_id = v.id AND dt.fin_en IS NULL
  WHERE v.proceso_id = ANY($1::int[]) AND e.codigo = $2
  ORDER BY p.orden, p.nombre, v.salida_en`;

export class RepositorioViajesPg implements RepositorioViajes {
  constructor(private readonly db: BaseDeDatos) {}

  async listar(filtro: FiltroViajes): Promise<ViajeDetalle[]> {
    const filas = await this.db.consultar<FilaViaje>(SQL_LISTAR, [filtro.procesoIds, filtro.estado]);
    return filas.map(aDetalle);
  }

  async registrar(v: NuevoViaje): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO viaje (proceso_id, motorista_id, unidad_id, origen_id, destino_id, salida_en, observaciones)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [v.procesoId, v.motoristaId, v.unidadId, v.origenId, v.destinoId, v.salidaEn, v.observaciones],
    );
    return fila!.id;
  }

  async obtenerEstado(id: number): Promise<EstadoViaje | null> {
    const [fila] = await this.db.consultar<{ estado: EstadoViaje }>(
      `SELECT e.codigo AS estado FROM viaje v JOIN estado_viaje e ON e.id = v.estado_viaje_id WHERE v.id = $1`,
      [id],
    );
    return fila?.estado ?? null;
  }

  async finalizar(id: number, llegadaEn: Date): Promise<void> {
    await this.db.transaccion(async (tx) => {
      await tx.consultar(
        `UPDATE detencion SET fin_en = GREATEST($2, inicio_en) WHERE viaje_id = $1 AND fin_en IS NULL`,
        [id, llegadaEn],
      );
      await tx.consultar(
        `UPDATE viaje
           SET estado_viaje_id = (SELECT id FROM estado_viaje WHERE codigo = 'FINALIZADO'),
               llegada_en = GREATEST($2, salida_en)
         WHERE id = $1`,
        [id, llegadaEn],
      );
    });
  }
}

function aDetalle(f: FilaViaje): ViajeDetalle {
  return {
    id: f.id,
    estado: f.estado,
    salidaEn: f.salida_en.toISOString(),
    llegadaEn: f.llegada_en ? f.llegada_en.toISOString() : null,
    observaciones: f.observaciones,
    proceso: { id: f.proceso_id, codigo: f.proceso_codigo, nombre: f.proceso_nombre, color: f.proceso_color },
    motorista: { id: f.motorista_id, nombre: f.motorista_nombre, telefono: f.motorista_telefono },
    unidad: { id: f.unidad_id, placa: f.unidad_placa, tipo: f.unidad_tipo },
    proveedor: { id: f.proveedor_id, nombre: f.proveedor_nombre },
    origen: { id: f.origen_id, nombre: f.origen_nombre },
    destino: { id: f.destino_id, nombre: f.destino_nombre },
    detencionActiva:
      f.detencion_id !== null && f.detencion_inicio_en !== null
        ? { id: f.detencion_id, inicioEn: f.detencion_inicio_en.toISOString(), motivo: f.detencion_motivo }
        : null,
  };
}
