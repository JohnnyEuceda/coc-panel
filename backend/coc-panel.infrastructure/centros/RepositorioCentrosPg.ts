import type { RepositorioCentros } from '../../coc-panel.applications/centros/contratos';
import type { Centro, DatosCentro } from '../../coc-panel.domain/centros/Centro';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import { conContexto } from '../persistencia/contexto';

export class RepositorioCentrosPg implements RepositorioCentros {
  constructor(private readonly db: BaseDeDatos) {}

  listar(): Promise<Centro[]> {
    return this.db.consultar<Centro>(
      `SELECT c.id, c.nombre, c.pais, c.activo,
              (SELECT count(*)::int FROM usuario u WHERE u.centro_id = c.id AND NOT u.es_global) AS usuarios
       FROM centro_operacion c ORDER BY c.nombre`,
    );
  }

  crear(d: DatosCentro, umbrales: readonly { minutos: number; mensaje: string }[]): Promise<number> {
    // Contexto de sistema solo para sembrar los umbrales del centro nuevo (RLS).
    return conContexto({ sistema: true }, () =>
      this.db.transaccion(async (tx) => {
        const [fila] = await tx.consultar<{ id: number }>(
          'INSERT INTO centro_operacion (nombre, pais, activo) VALUES ($1, $2, $3) RETURNING id',
          [d.nombre, d.pais, d.activo],
        );
        for (const u of umbrales) {
          await tx.consultar(
            'INSERT INTO umbral_detencion (centro_id, proceso_id, minutos, mensaje) VALUES ($1, NULL, $2, $3)',
            [fila!.id, u.minutos, u.mensaje],
          );
        }
        return fila!.id;
      }),
    );
  }

  async actualizar(id: number, d: DatosCentro): Promise<boolean> {
    const filas = await this.db.consultar(
      'UPDATE centro_operacion SET nombre = $2, pais = $3, activo = $4 WHERE id = $1 RETURNING id',
      [id, d.nombre, d.pais, d.activo],
    );
    return filas.length > 0;
  }

  async cerrarSesionesDelCentro(id: number): Promise<void> {
    await this.db.consultar(
      'DELETE FROM sesion s USING usuario u WHERE u.id = s.usuario_id AND u.centro_id = $1 AND NOT u.es_global',
      [id],
    );
  }
}
