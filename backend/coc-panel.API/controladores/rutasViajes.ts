import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { esquemaParametroId } from '../../coc-panel.applications/comun/esquemas';
import type { Reloj } from '../../coc-panel.applications/comun/Reloj';
import { tienePermiso } from '../../coc-panel.domain/acceso/Permisos';
import type { ActualizarViaje, AgregarComentarioViaje, ListarComentariosViaje, ConsultarHistorial, EliminarViaje, FinalizarViaje, ListarViajes, ObtenerViaje, RegistrarViaje } from '../../coc-panel.applications/viajes/CasosDeUsoViajes';
import { esquemaFiltro, esquemaHistorial, esquemaViaje, esquemaEdicion } from '../../coc-panel.applications/viajes/dtos';

export interface CasosDeUsoViajes {
  listarComentarios: ListarComentariosViaje;
  agregarComentario: AgregarComentarioViaje;
  listar: ListarViajes;
  historial: ConsultarHistorial;
  obtener: ObtenerViaje;
  registrar: RegistrarViaje;
  actualizar: ActualizarViaje;
  finalizar: FinalizarViaje;
  eliminar: EliminarViaje;
}

export function registrarRutasViajes(app: FastifyInstance, casos: CasosDeUsoViajes, reloj: Reloj): void {
  app.get('/viajes', async (request) => {
    const filtro = esquemaFiltro.parse(request.query);
    const viajes = await casos.listar.ejecutar(filtro);
    // servidorAhora permite al cliente corregir diferencias de reloj en el cronómetro.
    return { servidorAhora: reloj.ahora().toISOString(), viajes };
  });

  app.get('/viajes/historial', async (request) => {
    const f = esquemaHistorial.parse(request.query);
    return casos.historial.ejecutar({ ...f, unidad: f.unidad || undefined });
  });

  app.get('/viajes/:id', async (request) => {
    const { id } = esquemaParametroId.parse(request.params);
    return casos.obtener.ejecutar(id);
  });

  app.post('/viajes', async (request, reply) => {
    const datos = esquemaViaje.parse(request.body);
    const creado = await casos.registrar.ejecutar({
      ...datos,
      salidaEn: datos.salidaEn ?? reloj.ahora(),
      observaciones: datos.observaciones ?? null,
    });
    return reply.status(201).send(creado);
  });

  app.put('/viajes/:id', async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    const datos = esquemaEdicion.parse(request.body);
    const u = request.usuario;
    await casos.actualizar.ejecutar(
      id,
      { ...datos, observaciones: datos.observaciones ?? null },
      {
        enRuta: !!u && tienePermiso(u, 'viajes.editar_en_ruta'),
        finalizados: !!u && tienePermiso(u, 'viajes.editar_finalizados'),
      },
    );
    return reply.status(204).send();
  });

  app.post('/viajes/:id/finalizar', async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    const { observacionFinal } = z
      .object({ observacionFinal: z.string().max(500).nullable().default(null) })
      .parse(request.body ?? {});
    await casos.finalizar.ejecutar(id, observacionFinal);
    return reply.status(204).send();
  });

  app.get('/viajes/:id/comentarios', async (request) => {
    const { id } = esquemaParametroId.parse(request.params);
    return casos.listarComentarios.ejecutar(id);
  });

  app.post('/viajes/:id/comentarios', async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    const { texto } = z.object({ texto: z.string() }).parse(request.body);
    return reply.status(201).send(await casos.agregarComentario.ejecutar(id, texto));
  });

  app.delete('/viajes/:id', async (request, reply) => {
    const { id } = esquemaParametroId.parse(request.params);
    await casos.eliminar.ejecutar(id);
    return reply.status(204).send();
  });
}
