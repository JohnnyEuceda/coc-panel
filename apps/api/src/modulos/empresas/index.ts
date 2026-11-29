import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId, listaIds } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarEmpresa,
  CrearEmpresa,
  EliminarEmpresa,
  ListarEmpresas,
} from './aplicacion/CasosDeUsoEmpresas';
import { RepositorioEmpresasPg } from './infraestructura/RepositorioEmpresasPg';

const esquemaEmpresa = z.object({
  nombre: z.string(),
  comentarios: z.string().nullable().default(null),
  activo: z.boolean().default(true),
  procesoIds: listaIds,
});

/** Vertical slice "empresas": transportistas y los procesos que atienden. */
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
        await actualizar.ejecutar(id, esquemaEmpresa.parse(request.body));
        return reply.status(204).send();
      });
      app.delete('/empresas/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
