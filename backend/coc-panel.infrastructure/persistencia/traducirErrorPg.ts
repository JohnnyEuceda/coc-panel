import { Conflicto, DatosInvalidos } from '../../coc-panel.domain/comun/errores';

interface ErrorPg {
  code?: string;
  constraint?: string;
  detail?: string;
}

/** Mensajes claros para las restricciones de unicidad conocidas. */
const MENSAJES_DUPLICADO: Record<string, string> = {
  uq_grupo_nombre: 'Ya tienes un grupo con ese nombre.',
  uq_proceso_nombre: 'Ya existe un proceso con ese nombre.',
  uq_empresa_nombre: 'Ya existe una empresa con ese nombre.',
  uq_motorista_dni: 'Ya existe un motorista con ese DNI.',
  uq_unidad_placa: 'Ya existe una unidad con esa placa.',
  uq_ubicacion_nombre: 'Ya existe un plantel con ese nombre.',
  uq_umbral_proceso_minutos: 'Ese umbral de minutos ya existe.',
  uq_tipo_ubicacion_nombre: 'Ya existe un tipo de plantel con ese nombre.',
  uq_tipo_unidad_nombre: 'Ya existe un tipo de unidad con ese nombre.',
  uq_usuario_correo: 'Ya existe un usuario con ese correo.',
  rol_nombre_key: 'Ya existe un rol con ese nombre.',
  centro_operacion_nombre_key: 'Ya existe un centro con ese nombre.',
};

/**
 * Traduce errores de PostgreSQL a errores de dominio, para que las capas
 * superiores no dependan de códigos de Postgres.
 */
export function traducirErrorPg(error: unknown): unknown {
  const e = error as ErrorPg;
  switch (e?.code) {
    case '23503': // foreign_key_violation
      // Al borrar: el registro todavía es usado por otro (p. ej. un viaje).
      if (e.detail?.includes('still referenced')) {
        return new Conflicto(
          'No se puede borrar porque está en uso (por ejemplo, en viajes, unidades o planteles). Desactívalo o reasígnalo primero.',
        );
      }
      return new DatosInvalidos(`Referencia inexistente (${e.constraint ?? 'llave foránea'}).`);
    case '23505': // unique_violation
      return new Conflicto(MENSAJES_DUPLICADO[e.constraint ?? ''] ?? `Registro duplicado (${e.constraint ?? 'único'}).`);
    case '23514': // check_violation
      return new DatosInvalidos(`Regla de datos no cumplida (${e.constraint ?? 'check'}).`);
    case '42501': // insufficient_privilege: la fila no cumple la política RLS (otro centro)
      return new DatosInvalidos('Algún dato no pertenece a tu centro de operaciones.');
    case '22P02': // invalid_text_representation
    case '22007': // invalid_datetime_format
      return new DatosInvalidos('Formato de dato inválido.');
    default:
      return error;
  }
}
