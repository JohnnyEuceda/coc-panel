import Fastify, { type FastifyInstance } from 'fastify';
import type { ModuloHttp } from './comun/ModuloHttp';
import { registrarManejadorErrores } from './comun/manejadorErrores';
import type { ValidarSesion } from '../coc-panel.applications/acceso/CasosDeUsoAcceso';
import { registrarSeguridad } from './seguridad/seguridadHttp';

export interface OpcionesServidor {
  readonly nivelLog: string;
  readonly validarSesion: ValidarSesion;
  /** Orígenes web autorizados (anti-CSRF), además del mismo host. */
  readonly origenesPermitidos: readonly string[];
  /** true en HTTPS: agrega HSTS. */
  readonly https: boolean;
}

/**
 * Arma el servidor HTTP. No conoce los módulos concretos: recibe la lista
 * (Dependency Inversion) y registra cada uno bajo /api, detrás de la capa
 * de seguridad (sesión, anti-CSRF, permisos y contexto por centro).
 */
export async function crearServidor(modulos: readonly ModuloHttp[], opciones: OpcionesServidor): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: opciones.nivelLog,
      // Nunca escribir cookies ni cabeceras de sesión en los registros.
      redact: ['req.headers.cookie', 'res.headers["set-cookie"]'],
    },
    // Detrás de un proxy (nginx local; Vercel + Render en la nube): la IP del
    // cliente llega en X-Forwarded-For (el proxy de entrada la reemplaza).
    trustProxy: true,
    bodyLimit: 256 * 1024,
  });
  registrarManejadorErrores(app);

  // Cabeceras de seguridad en TODAS las respuestas de la API (JSON, nunca HTML).
  app.addHook('onSend', async (_request, reply, carga) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    reply.header('Cross-Origin-Resource-Policy', 'same-origin');
    if (opciones.https) reply.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    reply.removeHeader('X-Powered-By');
    return carga;
  });

  await app.register(
    async (api) => {
      registrarSeguridad(api, opciones.validarSesion, opciones.origenesPermitidos);
      api.get('/salud', async () => ({ estado: 'ok' }));
      for (const modulo of modulos) {
        await modulo.registrar(api);
      }
    },
    { prefix: '/api' },
  );

  return app;
}
