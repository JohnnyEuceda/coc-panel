import type { FastifyInstance } from 'fastify';
import {
  esquemaNombreCatalogo,
  type CasosCatalogoSimple,
} from '../../coc-panel.applications/catalogoSimple/CatalogoSimple';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';

/** Controlador genérico del catálogo simple: GET / POST / PUT :id / DELETE :id bajo `ruta`. */
export function registrarRutasCatalogoSimple(app: FastifyInstance, ruta: string, casos: CasosCatalogoSimple): void {
  app.get(ruta, async () => casos.listar());

  app.post(ruta, async (request, reply) =>
    reply.status(201).send(await casos.crear(esquemaNombreCatalogo.parse(request.body).nombre)),
  );

  app.put(`${ruta}/:id`, async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    await casos.renombrar(id, esquemaNombreCatalogo.parse(request.body).nombre);
    return reply.status(204).send();
  });

  app.delete(`${ruta}/:id`, async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    await casos.eliminar(id);
    return reply.status(204).send();
  });
}
