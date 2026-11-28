import { Conflicto, DatosInvalidos } from '../../dominio/errores';

interface ErrorPg {
  code?: string;
  constraint?: string;
  detail?: string;
}

/**
 * Traduce errores de PostgreSQL a errores de dominio, para que las capas
 * superiores no dependan de códigos de Postgres.
 */
export function traducirErrorPg(error: unknown): unknown {
  const e = error as ErrorPg;
  switch (e?.code) {
    case '23503': // foreign_key_violation
      return new DatosInvalidos(`Referencia inexistente (${e.constraint ?? 'llave foránea'}).`);
    case '23505': // unique_violation
      return new Conflicto(`Registro duplicado (${e.constraint ?? 'único'}).`);
    case '23514': // check_violation
      return new DatosInvalidos(`Regla de datos no cumplida (${e.constraint ?? 'check'}).`);
    case '22P02': // invalid_text_representation
      return new DatosInvalidos('Formato de dato inválido.');
    default:
      return error;
  }
}
