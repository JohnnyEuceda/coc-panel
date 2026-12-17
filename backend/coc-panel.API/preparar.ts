import { leerEntorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { prepararBase } from './preparacion';

/**
 * `npm run preparar`: migra la base de la nube y asegura el rol coc_app y el
 * usuario global, sin levantar el servidor. Se corre con la URL del DUEÑO
 * (DATABASE_URL), que nunca se carga en Vercel.
 */
prepararBase(leerEntorno())
  .then(() => {
    console.log('[preparar] Base lista.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('[preparar] Falló:', error);
    process.exit(1);
  });
