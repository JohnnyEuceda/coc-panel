import { z } from 'zod';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId, idPositivo } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarUnidad,
  CrearUnidad,
  EliminarUnidad,
  ListarTiposUnidad,
  ListarUnidades,
} from './aplicacion/CasosDeUsoUnidades';
import { ConsultaEmpresasUnidadPg, RepositorioUnidadesPg } from './infraestructura/RepositorioUnidadesPg';

const esquemaUnidad = z.object({
  placa: z.string(),
  registro: z.string().nullable().default(null),
  tipoUnidadId: idPositivo,
  empresaId: idPositivo,
  procesoId: idPositivo,
  activo: z.boolean().default(true),
});

/** Vertical slice "unidades": vehículos con su tipo, empresa y proceso. */
export function crearModuloUnidades(db: BaseDeDatos): ModuloHttp {
  const repositorio = new RepositorioUnidadesPg(db);
  const empresas = new ConsultaEmpresasUnidadPg(db);
  const listar = new ListarUnidades(repositorio);
  const tipos = new ListarTiposUnidad(repositorio);
  const crear = new CrearUnidad(repositorio, empresas);
  const actualizar = new ActualizarUnidad(repositorio, empresas);
  const eliminar = new EliminarUnidad(repositorio);

  return {
    nombre: 'unidades',
    registrar(app) {
      app.get('/unidades', async () => listar.ejecutar());
      app.get('/tipos-unidad', async () => tipos.ejecutar());
      app.post('/unidades', async (request, reply) =>
        reply.status(201).send(await crear.ejecutar(esquemaUnidad.parse(request.body))),
      );
      app.put('/unidades/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await actualizar.ejecutar(id, esquemaUnidad.parse(request.body));
        return reply.status(204).send();
      });
      app.delete('/unidades/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
    },
  };
}
