import { leerEntorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { urlConRolAplicacion } from '../coc-panel.infrastructure/persistencia/rolAplicacion';
import { construirAplicacion } from './aplicacion';
import { prepararBase } from './preparacion';

/**
 * Arranque como servidor siempre encendido (Docker local).
 * 1. Con el dueño: migraciones, rol coc_app y usuario global.
 * 2. Atiende con el rol sin privilegios.
 * En Vercel el punto de entrada es vercel.ts y la preparación va aparte (preparar.ts).
 */
async function iniciar(): Promise<void> {
  const entorno = leerEntorno();
  await prepararBase(entorno);

  const { app, db } = await construirAplicacion(entorno, urlConRolAplicacion(entorno.DATABASE_URL, entorno.DB_APP_PASSWORD!));

  const apagar = async (senal: string) => {
    app.log.info(`Recibido ${senal}, cerrando...`);
    await app.close();
    await db.cerrar();
    process.exit(0);
  };
  process.on('SIGINT', () => void apagar('SIGINT'));
  process.on('SIGTERM', () => void apagar('SIGTERM'));

  await app.listen({ port: entorno.PORT, host: entorno.HOST });
}

iniciar().catch((error) => {
  console.error('No se pudo iniciar la API:', error);
  process.exit(1);
});
