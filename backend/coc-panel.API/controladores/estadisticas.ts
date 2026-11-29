import { esquemaConsultaEstadisticas } from '../../coc-panel.applications/estadisticas/dtos';
import { ObtenerEstadisticas } from '../../coc-panel.applications/estadisticas/ObtenerEstadisticas';
import { RepositorioEstadisticasPg } from '../../coc-panel.infrastructure/estadisticas/RepositorioEstadisticasPg';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';

/** Controlador de estadísticas: GET /estadisticas?periodo=&mio= */
export function crearModuloEstadisticas(db: BaseDeDatos, zonaHoraria: string): ModuloHttp {
  const obtener = new ObtenerEstadisticas(new RepositorioEstadisticasPg(db, zonaHoraria));

  return {
    nombre: 'estadisticas',
    registrar(app) {
      app.get('/estadisticas', async (request) => obtener.ejecutar(esquemaConsultaEstadisticas.parse(request.query)));
    },
  };
}
