import { Pool, types, type PoolClient } from 'pg';
import { contextoActual, type ContextoBD } from './contexto';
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

/** Fija el contexto (centro, usuario, sistema) solo para la transacción en curso. */
async function fijarContexto(cliente: PoolClient, ctx: ContextoBD): Promise<void> {
  await cliente.query(
    `SELECT set_config('app.centro_id', $1, true),
            set_config('app.usuario_id', $2, true),
            set_config('app.sistema', $3, true)`,
    [ctx.centroId?.toString() ?? '', ctx.usuarioId?.toString() ?? '', ctx.sistema ? 'on' : 'off'],
  );
}

/**
 * Cifrado de la conexión con PostgreSQL:
 *  - 'off': sin TLS (solo dentro de Docker en el mismo equipo).
 *  - 'require': TLS obligatorio (base en la nube).
 *  - 'verify': TLS + verifica el certificado con la CA dada (DB_CA_CERT).
 */
export interface OpcionesConexion {
  readonly ssl: 'off' | 'require' | 'verify';
  readonly ca?: string;
  readonly maximo?: number;
}

export function crearBaseDeDatos(urlConexion: string, opciones: OpcionesConexion = { ssl: 'off' }): BaseDeDatos {
  const ssl =
    opciones.ssl === 'off'
      ? false
      : opciones.ssl === 'verify'
        ? { rejectUnauthorized: true, ca: opciones.ca }
        : { rejectUnauthorized: false };
  const pool = new Pool({ connectionString: urlConexion, max: opciones.maximo ?? 15, ssl });
  const sinContexto = consultorDe(pool);

  const transaccion = async <T>(trabajo: (tx: Consultor) => Promise<T>): Promise<T> => {
    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      const ctx = contextoActual();
      if (ctx) await fijarContexto(cliente, ctx);
      const resultado = await trabajo(consultorDe(cliente));
      await cliente.query('COMMIT');
      return resultado;
    } catch (error) {
      await cliente.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      cliente.release();
    }
  };

  return {
    // Con contexto: cada consulta va en su transacción con el contexto fijado
    // (set_config(..., true) solo vive dentro de la transacción: no se filtra a otras peticiones).
    consultar<T>(sql: string, parametros: readonly unknown[] = []): Promise<T[]> {
      if (!contextoActual()) return sinContexto.consultar<T>(sql, parametros);
      return transaccion((tx) => tx.consultar<T>(sql, parametros));
    },
    transaccion,
    cerrar: () => pool.end(),
  };
}
