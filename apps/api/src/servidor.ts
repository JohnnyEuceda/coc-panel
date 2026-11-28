import Fastify, { type FastifyInstance } from 'fastify';
import type { ModuloHttp } from './shared/http/ModuloHttp';
import { registrarManejadorErrores } from './shared/http/manejadorErrores';

/**
 * Arma el servidor HTTP. No conoce los módulos concretos: recibe la lista
 * (Dependency Inversion) y registra cada uno bajo /api.
 */
export async function crearServidor(
  modulos: readonly ModuloHttp[],
  opciones: { nivelLog: string },
): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: opciones.nivelLog } });
  registrarManejadorErrores(app);

  await app.register(
    async (api) => {
      api.get('/salud', async () => ({ estado: 'ok', modulos: modulos.map((m) => m.nombre) }));
      for (const modulo of modulos) {
        await modulo.registrar(api);
      }
    },
    { prefix: '/api' },
  );

  return app;
}
