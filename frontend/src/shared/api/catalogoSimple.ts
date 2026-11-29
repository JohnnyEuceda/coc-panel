import { pedir } from './http';

/** Elemento de un catálogo simple (id + nombre) editable desde los formularios. */
export interface ElementoCatalogo {
  id: number;
  nombre: string;
  /** Cuántos registros lo usan; si es > 0 no se puede borrar. */
  enUso: number;
}

export interface ApiCatalogoSimple {
  listar: () => Promise<ElementoCatalogo[]>;
  crear: (nombre: string) => Promise<{ id: number }>;
  renombrar: (id: number, nombre: string) => Promise<void>;
  eliminar: (id: number) => Promise<void>;
}

/** Crea el cliente de un catálogo simple a partir de su ruta (p. ej. "/tipos-plantel"). */
export function crearApiCatalogoSimple(ruta: string): ApiCatalogoSimple {
  return {
    listar: () => pedir<ElementoCatalogo[]>(ruta),
    crear: (nombre) => pedir<{ id: number }>(ruta, { metodo: 'POST', cuerpo: { nombre } }),
    renombrar: (id, nombre) => pedir<void>(`${ruta}/${id}`, { metodo: 'PUT', cuerpo: { nombre } }),
    eliminar: (id) => pedir<void>(`${ruta}/${id}`, { metodo: 'DELETE' }),
  };
}

export const apiTiposPlantel = crearApiCatalogoSimple('/tipos-plantel');
export const apiTiposUnidad = crearApiCatalogoSimple('/tipos-unidad');
