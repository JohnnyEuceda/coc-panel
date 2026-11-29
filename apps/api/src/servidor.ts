import Fastify, { type FastifyInstance } from 'fastify';
import type { ModuloHttp } from './shared/http/ModuloHttp';
import { registrarManejadorErrores } from './shared/http/manejadorErrores';
import type { ValidarSesion } from './modulos/acceso/aplicacion/CasosDeUsoAcceso';
import { registrarSeguridad } from './modulos/acceso/http/seguridadHttp';

/**
 * Arma el servidor HTTP. No conoce los módulos concretos: recibe la lista
 * (Dependency Inversion) y registra cada uno bajo /api, detrás de la capa
 * de seguridad (sesión, anti-CSRF, permisos y contexto por centro).
 */
export async function crearServidor(
  modulos: readonly ModuloHttp[],
  opciones: { nivelLog: string; validarSesion: ValidarSesion },
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: opciones.nivelLog,
      // Nunca escribir cookies ni cabeceras de sesión en los registros.
      redact: ['req.headers.cookie', 'res.headers["set-cookie"]'],
    },
    // Solo nginx (mismo docker) habla con la API: la IP real viene en X-Forwarded-For.
    trustProxy: true,
    bodyLimit: 256 * 1024,
  });
  registrarManejadorErrores(app);

  await app.register(
    async (api) => {
      registrarSeguridad(api, opciones.validarSesion);
      api.get('/salud', async () => ({ estado: 'ok' }));
      for (const modulo of modulos) {
        await modulo.registrar(api);
      }
    },
    { prefix: '/api' },
  );

  return app;
}
