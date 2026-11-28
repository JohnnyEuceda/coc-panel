import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { ObtenerOpcionesViaje } from './aplicacion/ObtenerOpcionesViaje';
import { RepositorioCatalogosPg } from './infraestructura/RepositorioCatalogosPg';

const idOpcional = z.coerce.number().int().positive().optional();

const esquemaConsulta = z.object({
  procesoId: z.coerce.number().int().positive(),
  motoristaId: idOpcional,
  unidadId: idOpcional,
  origenId: idOpcional,
  destinoId: idOpcional,
});

/** Vertical slice "catálogos": opciones del formulario de viaje, según el proceso. */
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
