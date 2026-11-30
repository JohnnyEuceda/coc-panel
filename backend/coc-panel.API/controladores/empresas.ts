import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ActualizarEmpresa, CrearEmpresa, EliminarEmpresa, ListarEmpresas } from '../../coc-panel.applications/empresas/CasosDeUsoEmpresas';
import { RepositorioEmpresasPg } from '../../coc-panel.infrastructure/empresas/RepositorioEmpresasPg';
import { esquemaEmpresa } from '../../coc-panel.applications/empresas/dtos';

/** Controlador "empresas": transportistas y los procesos que atienden. */
export function crearModuloEmpresas(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioEmpresasPg(db);
  const listar = new ListarEmpresas(repositorio);
  const crear = new CrearEmpresa(repositorio);
  const actualizar = new ActualizarEmpresa(repositorio);
  const eliminar = new EliminarEmpresa(repositorio);

  return {
    nombre: 'empresas',
    registrar(app) {
      app.get('/empresas', async () => listar.ejecutar());
      app.post('/empresas', async (request, reply) =>
        reply.status(201).send(await crear.ejecutar(esquemaEmpresa.parse(request.body))),
      );
      app.put('/empresas/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        // Devuelve cuántos motoristas y unidades quedaron inactivos (si se desactivó).
        return reply.send(await actualizar.ejecutar(id, esquemaEmpresa.parse(request.body)));
      });
      app.delete('/empresas/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
