import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { leerEntorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { construirAplicacion } from './aplicacion';

/**
 * Punto de entrada en Vercel (función serverless).
 * - DATABASE_URL aquí es la del rol SIN privilegios (coc_app) por el pooler de Neon:
 *   la función nunca conoce la credencial del dueño ni corre migraciones.
 * - La aplicación se arma una vez por instancia y se reutiliza entre peticiones.
 * - Pocas conexiones por instancia: el pooler de Neon reparte el resto.
 */
let aplicacion: Promise<FastifyInstance> | undefined;

function obtenerAplicacion(): Promise<FastifyInstance> {
  if (!aplicacion) {
    aplicacion = (async () => {
      const entorno = leerEntorno();
      const { app } = await construirAplicacion(entorno, entorno.DATABASE_URL, 3);
      await app.ready();
      return app;
    })();
    aplicacion.catch(() => {
      aplicacion = undefined;
    });
  }
  return aplicacion;
}

export default async function manejador(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = await obtenerAplicacion();
  app.server.emit('request', req, res);
}
