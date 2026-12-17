// Función de Vercel: toda petición a /api/* llega aquí (ver vercel.json).
// La lógica vive en el backend por capas; esto solo la expone.
import manejador from '../backend/coc-panel.API/vercel';

export default manejador;
