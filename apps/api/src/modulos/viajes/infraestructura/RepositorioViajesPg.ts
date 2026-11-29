import type { BaseDeDatos } from '../../../shared/infraestructura/db/BaseDeDatos';
import type {
  ComentarioViaje,
  DatosEdicionViaje,
  EstadoViaje,
  FiltroHistorial,
  FiltroViajes,
  HechosViaje,
  NuevoViaje,
  PaginaHistorial,
  ViajeDetalle,
  ViajeEditable,
} from '../dominio/Viaje';
import type { ConsultaReglasViaje, RepositorioViajes } from '../dominio/RepositorioViajes';

interface FilaViaje {
  id: number;
  estado: EstadoViaje;
  salida_en: Date;
  llegada_en: Date | null;
  observaciones: string | null;
  observacion_final: string | null;
  proceso_id: number;
  proceso_nombre: string;
  proceso_color: string;
  motorista_id: number;
  motorista_nombre: string;
  motorista_telefono: string | null;
  unidad_id: number;
  unidad_placa: string;
  unidad_registro: string | null;
  unidad_tipo: string;
  empresa_id: number;
  empresa_nombre: string;
  origen_id: number;
  origen_nombre: string;
  destino_id: number;
  destino_nombre: string;
  detencion_id: number | null;
  detencion_inicio_en: Date | null;
  detencion_motivo: string | null;
  detenciones_cantidad: number;
  detenciones_minutos: number;
  comentarios: number;
}

/**
 * Modelo de lectura: une "detencion" para mostrar el cronómetro y los totales.
 * Las ESCRITURAS de detenciones viven en su propio slice.
 */
const SQL_DETALLE = `
  SELECT v.id, e.codigo AS estado, v.salida_en, v.llegada_en, v.observaciones, v.observacion_final,
         p.id  AS proceso_id,  p.nombre AS proceso_nombre, p.color AS proceso_color,
         m.id  AS motorista_id, m.nombre_completo AS motorista_nombre, m.telefono AS motorista_telefono,
         u.id  AS unidad_id,   u.placa AS unidad_placa, u.numero_registro AS unidad_registro, tu.nombre AS unidad_tipo,
         em.id AS empresa_id,  em.nombre AS empresa_nombre,
         o.id  AS origen_id,   o.nombre AS origen_nombre,
         d.id  AS destino_id,  d.nombre AS destino_nombre,
         dt.id AS detencion_id, dt.inicio_en AS detencion_inicio_en, dt.motivo AS detencion_motivo,
         tot.cantidad AS detenciones_cantidad, tot.minutos AS detenciones_minutos,
         (SELECT count(*)::int FROM viaje_comentario c WHERE c.viaje_id = v.id) AS comentarios
  FROM viaje v
  JOIN estado_viaje e  ON e.id  = v.estado_viaje_id
  JOIN proceso p       ON p.id  = v.proceso_id
  JOIN motorista m     ON m.id  = v.motorista_id
  JOIN unidad u        ON u.id  = v.unidad_id
  JOIN tipo_unidad tu  ON tu.id = u.tipo_unidad_id
  JOIN empresa em      ON em.id = u.empresa_id
  JOIN ubicacion o     ON o.id  = v.origen_id
  JOIN ubicacion d     ON d.id  = v.destino_id
  LEFT JOIN detencion dt ON dt.viaje_id = v.id AND dt.fin_en IS NULL
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS cantidad,
           COALESCE(round(sum(extract(epoch FROM COALESCE(x.fin_en, now()) - x.inicio_en)) / 60), 0)::int AS minutos
    FROM detencion x WHERE x.viaje_id = v.id
  ) tot`;

export class RepositorioViajesPg implements RepositorioViajes, ConsultaReglasViaje {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly zonaHoraria: string,
  ) {}

  async listar(filtro: FiltroViajes): Promise<ViajeDetalle[]> {
    const filas = await this.db.consultar<FilaViaje>(
      `${SQL_DETALLE}
       WHERE v.proceso_id = ANY($1::int[]) AND e.codigo = $2
       ORDER BY p.orden, p.nombre, v.salida_en`,
      [filtro.procesoIds, filtro.estado],
    );
    return filas.map(aDetalle);
  }

  async historial(f: FiltroHistorial): Promise<PaginaHistorial> {
    const parametros: unknown[] = [this.zonaHoraria];
    // "$1::text IS NOT NULL" garantiza que $1 (zona horaria) siempre se use, aunque no haya filtros de fecha.
    const condiciones: string[] = [`e.codigo = 'FINALIZADO'`, '$1::text IS NOT NULL'];
    const agregar = (valor: unknown, sql: (n: string) => string) => {
      parametros.push(valor);
      condiciones.push(sql(`$${parametros.length}`));
    };
    // Fechas inclusivas, interpretadas en la zona horaria del COC.
    const desde = (n: string) => `(${n}::date::timestamp AT TIME ZONE $1)`;
    const hasta = (n: string) => `((${n}::date + 1)::timestamp AT TIME ZONE $1)`;

    if (f.procesoIds.length > 0) agregar(f.procesoIds, (n) => `v.proceso_id = ANY(${n}::int[])`);
    if (f.motoristaId) agregar(f.motoristaId, (n) => `v.motorista_id = ${n}`);
    if (f.empresaId) agregar(f.empresaId, (n) => `u.empresa_id = ${n}`);
    if (f.unidad) {
      const texto = `%${f.unidad.toUpperCase().replace(/[%_\\]/g, '')}%`;
      agregar(texto, (n) => `(upper(u.placa) LIKE ${n} OR upper(COALESCE(u.numero_registro, '')) LIKE ${n})`);
    }
    if (f.salidaDesde) agregar(f.salidaDesde, (n) => `v.salida_en >= ${desde(n)}`);
    if (f.salidaHasta) agregar(f.salidaHasta, (n) => `v.salida_en < ${hasta(n)}`);
    if (f.llegadaDesde) agregar(f.llegadaDesde, (n) => `v.llegada_en >= ${desde(n)}`);
    if (f.llegadaHasta) agregar(f.llegadaHasta, (n) => `v.llegada_en < ${hasta(n)}`);
    if (f.operadorId)
      agregar(
        f.operadorId,
        (n) => `EXISTS (SELECT 1 FROM monitoreo_operador m WHERE m.usuario_id = ${n} AND m.proceso_id = v.proceso_id
                 AND m.desde <= COALESCE(v.llegada_en, now()) AND m.hasta >= v.salida_en)`,
      );
    if (f.detenciones === 'con') condiciones.push('EXISTS (SELECT 1 FROM detencion z WHERE z.viaje_id = v.id)');
    if (f.detenciones === 'sin') condiciones.push('NOT EXISTS (SELECT 1 FROM detencion z WHERE z.viaje_id = v.id)');

    const where = `WHERE ${condiciones.join(' AND ')}`;
    const [conteo] = await this.db.consultar<{ total: number }>(
      `SELECT count(*)::int AS total
       FROM viaje v JOIN estado_viaje e ON e.id = v.estado_viaje_id JOIN unidad u ON u.id = v.unidad_id
       ${where}`,
      parametros,
    );
    const filas = await this.db.consultar<FilaViaje>(
      `${SQL_DETALLE} ${where}
       ORDER BY v.llegada_en DESC NULLS LAST, v.id DESC
       LIMIT ${f.limite} OFFSET ${(f.pagina - 1) * f.limite}`,
      parametros,
    );
    return { total: conteo?.total ?? 0, pagina: f.pagina, limite: f.limite, viajes: filas.map(aDetalle) };
  }

  async obtener(id: number): Promise<ViajeEditable | null> {
    const [fila] = await this.db.consultar<ViajeEditable>(
      `SELECT v.id, e.codigo AS estado, v.proceso_id AS "procesoId", v.motorista_id AS "motoristaId",
              v.unidad_id AS "unidadId", v.origen_id AS "origenId", v.destino_id AS "destinoId",
              v.salida_en AS "salidaEn", v.llegada_en AS "llegadaEn",
              v.observaciones, v.observacion_final AS "observacionFinal"
       FROM viaje v JOIN estado_viaje e ON e.id = v.estado_viaje_id
       WHERE v.id = $1`,
      [id],
    );
    return fila ?? null;
  }

  async obtenerEstado(id: number): Promise<EstadoViaje | null> {
    const [fila] = await this.db.consultar<{ estado: EstadoViaje }>(
      `SELECT e.codigo AS estado FROM viaje v JOIN estado_viaje e ON e.id = v.estado_viaje_id WHERE v.id = $1`,
      [id],
    );
    return fila?.estado ?? null;
  }

  async registrar(v: NuevoViaje): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO viaje (proceso_id, motorista_id, unidad_id, origen_id, destino_id, salida_en, observaciones)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [v.procesoId, v.motoristaId, v.unidadId, v.origenId, v.destinoId, v.salidaEn, v.observaciones],
    );
    return fila!.id;
  }

  async actualizar(id: number, v: DatosEdicionViaje): Promise<void> {
    await this.db.consultar(
      `UPDATE viaje
          SET proceso_id = $2, motorista_id = $3, unidad_id = $4, origen_id = $5, destino_id = $6,
              salida_en = $7, llegada_en = $8, observaciones = $9, observacion_final = $10
        WHERE id = $1`,
      [
        id,
        v.procesoId,
        v.motoristaId,
        v.unidadId,
        v.origenId,
        v.destinoId,
        v.salidaEn,
        v.llegadaEn,
        v.observaciones,
        v.observacionFinal,
      ],
    );
  }

  async finalizar(id: number, llegadaEn: Date, observacionFinal: string | null): Promise<void> {
    await this.db.transaccion(async (tx) => {
      await tx.consultar(
        `UPDATE detencion SET fin_en = GREATEST($2, inicio_en) WHERE viaje_id = $1 AND fin_en IS NULL`,
        [id, llegadaEn],
      );
      await tx.consultar(
        `UPDATE viaje
           SET estado_viaje_id = (SELECT id FROM estado_viaje WHERE codigo = 'FINALIZADO'),
               llegada_en = GREATEST($2, salida_en),
               observacion_final = $3
         WHERE id = $1`,
        [id, llegadaEn, observacionFinal],
      );
    });
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM viaje WHERE id = $1 RETURNING id', [id])).length > 0;
  }

  listarComentarios(viajeId: number): Promise<ComentarioViaje[]> {
    return this.db.consultar<ComentarioViaje>(
      `SELECT id, texto, creado_en AS "creadoEn" FROM viaje_comentario WHERE viaje_id = $1 ORDER BY creado_en, id`,
      [viajeId],
    );
  }

  async agregarComentario(viajeId: number, texto: string, en: Date): Promise<ComentarioViaje> {
    const [fila] = await this.db.consultar<ComentarioViaje>(
      `INSERT INTO viaje_comentario (viaje_id, texto, creado_en) VALUES ($1, $2, $3)
       RETURNING id, texto, creado_en AS "creadoEn"`,
      [viajeId, texto, en],
    );
    return fila!;
  }

  async hechos(v: NuevoViaje): Promise<HechosViaje> {
    const [fila] = await this.db.consultar<HechosViaje>(
      `SELECT
         (SELECT json_build_object(
                   'nombre', m.nombre_completo, 'empresaId', m.empresa_id, 'activo', m.activo,
                   'procesoIds', COALESCE((SELECT array_agg(proceso_id) FROM motorista_proceso WHERE motorista_id = m.id), '{}'),
                   'enListaNegra', EXISTS (SELECT 1 FROM motorista_bloqueo b WHERE b.motorista_id = m.id AND b.levantado_en IS NULL))
          FROM motorista m WHERE m.id = $2) AS motorista,
         (SELECT json_build_object('placa', u.placa, 'empresaId', u.empresa_id, 'procesoId', u.proceso_id, 'activo', u.activo)
          FROM unidad u WHERE u.id = $3) AS unidad,
         EXISTS (SELECT 1 FROM ubicacion_proceso WHERE ubicacion_id = $4 AND proceso_id = $1 AND rol = 'ORIGEN')  AS "origenHabilitado",
         EXISTS (SELECT 1 FROM ubicacion_proceso WHERE ubicacion_id = $5 AND proceso_id = $1 AND rol = 'DESTINO') AS "destinoHabilitado"`,
      [v.procesoId, v.motoristaId, v.unidadId, v.origenId, v.destinoId],
    );
    return fila!;
  }
}

function aDetalle(f: FilaViaje): ViajeDetalle {
  return {
    id: f.id,
    estado: f.estado,
    salidaEn: f.salida_en.toISOString(),
    llegadaEn: f.llegada_en ? f.llegada_en.toISOString() : null,
    observaciones: f.observaciones,
    observacionFinal: f.observacion_final,
    proceso: { id: f.proceso_id, nombre: f.proceso_nombre, color: f.proceso_color },
    motorista: { id: f.motorista_id, nombre: f.motorista_nombre, telefono: f.motorista_telefono },
    unidad: { id: f.unidad_id, placa: f.unidad_placa, registro: f.unidad_registro, tipo: f.unidad_tipo },
    empresa: { id: f.empresa_id, nombre: f.empresa_nombre },
    origen: { id: f.origen_id, nombre: f.origen_nombre },
    destino: { id: f.destino_id, nombre: f.destino_nombre },
    detencionActiva:
      f.detencion_id !== null && f.detencion_inicio_en !== null
        ? { id: f.detencion_id, inicioEn: f.detencion_inicio_en.toISOString(), motivo: f.detencion_motivo }
        : null,
    detenciones: { cantidad: f.detenciones_cantidad, minutos: f.detenciones_minutos },
    comentarios: f.comentarios,
  };
}
