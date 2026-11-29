import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Contexto de la petición para la base de datos. La API lo fija una vez por
 * petición (después de autenticar) y BaseDeDatos lo aplica en cada
 * transacción con set_config(): así las políticas de Row Level Security de
 * PostgreSQL filtran por centro y usuario sin que cada consulta lo repita.
 */
export interface ContextoBD {
  readonly centroId?: number;
  readonly usuarioId?: number;
  /** Procesos internos (migraciones, autenticación): ven todos los centros. */
  readonly sistema?: boolean;
}

export const almacenContexto = new AsyncLocalStorage<ContextoBD>();

export function conContexto<T>(contexto: ContextoBD, trabajo: () => T): T {
  return almacenContexto.run(contexto, trabajo);
}

export function contextoActual(): ContextoBD | undefined {
  return almacenContexto.getStore();
}
