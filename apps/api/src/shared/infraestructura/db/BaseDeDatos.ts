import { Pool, types, type PoolClient } from 'pg';
import { traducirErrorPg } from './traducirErrorPg';

// BIGINT (int8) llega como string por defecto; los ids caben en number.
types.setTypeParser(20, (valor) => Number.parseInt(valor, 10));
// NUMERIC llega como string; lo convertimos a number (coordenadas, etc.).
types.setTypeParser(1700, (valor) => Number.parseFloat(valor));

/** Ejecuta consultas SQL parametrizadas. */
export interface Consultor {
  consultar<T>(sql: string, parametros?: readonly unknown[]): Promise<T[]>;
}

/** Puerto de acceso a datos compartido por todos los módulos. */
export interface BaseDeDatos extends Consultor {
  transaccion<T>(trabajo: (tx: Consultor) => Promise<T>): Promise<T>;
  cerrar(): Promise<void>;
}

function consultorDe(cliente: Pool | PoolClient): Consultor {
  return {
    async consultar<T>(sql: string, parametros: readonly unknown[] = []): Promise<T[]> {
      try {
        const resultado = await cliente.query(sql, parametros as unknown[]);
        return resultado.rows as T[];
      } catch (error) {
        throw traducirErrorPg(error);
      }
    },
  };
}

export function crearBaseDeDatos(urlConexion: string): BaseDeDatos {
  const pool = new Pool({ connectionString: urlConexion, max: 10 });
  const base = consultorDe(pool);

  return {
    consultar: base.consultar,

    async transaccion<T>(trabajo: (tx: Consultor) => Promise<T>): Promise<T> {
      const cliente = await pool.connect();
      try {
        await cliente.query('BEGIN');
        const resultado = await trabajo(consultorDe(cliente));
        await cliente.query('COMMIT');
        return resultado;
      } catch (error) {
        await cliente.query('ROLLBACK');
        throw error;
      } finally {
        cliente.release();
      }
    },

    cerrar: () => pool.end(),
  };
}
