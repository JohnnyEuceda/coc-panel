import type { Consultor } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { ObtenerCatalogos } from './aplicacion/ObtenerCatalogos';
import { RepositorioCatalogosPg } from './infraestructura/RepositorioCatalogosPg';

/** Vertical slice "catálogos": opciones para los formularios. */
export function crearModuloCatalogos(db: Consultor): ModuloHttp {
  const obtenerCatalogos = new ObtenerCatalogos(new RepositorioCatalogosPg(db));

  return {
    nombre: 'catalogos',
    registrar(app) {
      app.get('/catalogos', async () => obtenerCatalogos.ejecutar());
    },
  };
}
