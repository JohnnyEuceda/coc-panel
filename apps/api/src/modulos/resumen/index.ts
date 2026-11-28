import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { ObtenerResumen } from './aplicacion/ObtenerResumen';
import { RepositorioResumenPg } from './infraestructura/RepositorioResumenPg';

/** Vertical slice "resumen": tarjetas de totales del panel. */
export function crearModuloResumen(db: BaseDeDatos, zonaHoraria: string): ModuloHttp {
  const obtener = new ObtenerResumen(new RepositorioResumenPg(db, zonaHoraria));
  return {
    nombre: 'resumen',
    registrar(app) {
      app.get('/resumen', async () => obtener.ejecutar());
    },
  };
}
