import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import { Detencion } from '../../coc-panel.domain/detenciones/Detencion';
import type { ConsultaViajes, RepositorioDetenciones, RepositorioUmbrales } from '../../coc-panel.applications/detenciones/contratos';
import type { Umbral, UmbralConfigurado } from '../../coc-panel.domain/detenciones/Umbral';

interface FilaDetencion {
  id: number;
  viaje_id: number;
  inicio_en: Date;
  fin_en: Date | null;
  motivo: string | null;
}

const aDetencion = (f: FilaDetencion) => new Detencion(f.id, f.viaje_id, f.inicio_en, f.fin_en, f.motivo);

export class RepositorioDetencionesPg implements RepositorioDetenciones {
  constructor(private readonly db: BaseDeDatos) {}

  async obtener(id: number): Promise<Detencion | null> {
    const [fila] = await this.db.consultar<FilaDetencion>(
      'SELECT id, viaje_id, inicio_en, fin_en, motivo FROM detencion WHERE id = $1',
      [id],
    );
    return fila ? aDetencion(fila) : null;
  }

  async obtenerActivaDeViaje(viajeId: number): Promise<Detencion | null> {
    const [fila] = await this.db.consultar<FilaDetencion>(
      'SELECT id, viaje_id, inicio_en, fin_en, motivo FROM detencion WHERE viaje_id = $1 AND fin_en IS NULL',
      [viajeId],
    );
    return fila ? aDetencion(fila) : null;
  }

  async crear(d: Detencion): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      'INSERT INTO detencion (viaje_id, inicio_en, motivo) VALUES ($1, $2, $3) RETURNING id',
      [d.viajeId, d.inicioEn, d.motivo],
    );
    return fila!.id;
  }

  async guardarFin(d: Detencion): Promise<void> {
    await this.db.consultar('UPDATE detencion SET fin_en = $2, motivo = $3 WHERE id = $1', [
      d.id,
      d.finEn,
      d.motivo,
    ]);
  }
}

export class RepositorioUmbralesPg implements RepositorioUmbrales {
  constructor(private readonly db: BaseDeDatos) {}

  async listar(): Promise<UmbralConfigurado[]> {
    return this.db.consultar<UmbralConfigurado>(`
      SELECT id, proceso_id AS "procesoId", minutos, mensaje
      FROM umbral_detencion
      ORDER BY proceso_id NULLS FIRST, minutos`);
  }

  async reemplazar(procesoId: number | null, umbrales: readonly Umbral[]): Promise<void> {
    await this.db.transaccion(async (tx) => {
      await tx.consultar('DELETE FROM umbral_detencion WHERE proceso_id IS NOT DISTINCT FROM $1', [procesoId]);
      for (const u of umbrales) {
        await tx.consultar('INSERT INTO umbral_detencion (proceso_id, minutos, mensaje) VALUES ($1, $2, $3)', [
          procesoId,
          u.minutos,
          u.mensaje,
        ]);
      }
    });
  }
}

/** Adaptador que responde lo que el slice de detenciones necesita de un viaje. */
export class ConsultaViajesPg implements ConsultaViajes {
  constructor(private readonly db: BaseDeDatos) {}

  async estaEnRuta(viajeId: number): Promise<boolean | null> {
    const [fila] = await this.db.consultar<{ en_ruta: boolean }>(
      `SELECT (e.codigo = 'EN_RUTA') AS en_ruta
       FROM viaje v JOIN estado_viaje e ON e.id = v.estado_viaje_id
       WHERE v.id = $1`,
      [viajeId],
    );
    return fila ? fila.en_ruta : null;
  }
}
