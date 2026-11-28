import type { Consultor } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import { ListarProcesos } from './aplicacion/ListarProcesos';
import { RepositorioProcesosPg } from './infraestructura/RepositorioProcesosPg';

/** Vertical slice "procesos": arma sus dependencias y expone sus rutas. */
export function crearModuloProcesos(db: Consultor): ModuloHttp {
  const listarProcesos = new ListarProcesos(new RepositorioProcesosPg(db));

  return {
    nombre: 'procesos',
    registrar(app) {
      app.get('/procesos', async () => listarProcesos.ejecutar());
    },
  };
}
