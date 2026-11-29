import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ObtenerOpcionesViaje } from '../../coc-panel.applications/catalogos/ObtenerOpcionesViaje';
import { RepositorioCatalogosPg } from '../../coc-panel.infrastructure/catalogos/RepositorioCatalogosPg';
import { esquemaConsulta } from '../../coc-panel.applications/catalogos/dtos';

/** Controlador "catálogos": opciones del formulario de viaje, según el proceso. */
export function crearModuloCatalogos(db: BaseDeDatos): ModuloHttp {
  const opciones = new ObtenerOpcionesViaje(new RepositorioCatalogosPg(db));

  return {
    nombre: 'catalogos',
    registrar(app) {
      app.get('/catalogos/viaje', async (request) => {
        const { procesoId, ...incluir } = esquemaConsulta.parse(request.query);
        return opciones.ejecutar(procesoId, incluir);
      });
    },
  };
}
