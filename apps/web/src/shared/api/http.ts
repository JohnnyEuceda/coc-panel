/** Error con el mensaje que devolvió la API. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
  ) {
    super(mensaje);
  }
}

/** Evento global: la sesión venció o se cerró desde otro lado → volver al inicio de sesión. */
export const EVENTO_SESION_VENCIDA = 'coc:sesion-vencida';

/**
 * Cliente HTTP mínimo hacia /api. Todas las features lo usan.
 * La sesión viaja en una cookie httpOnly (JavaScript no puede leerla).
 * La cabecera X-Requested-With es parte de la protección anti-CSRF: un sitio
 * ajeno no puede enviarla sin que el navegador lo bloquee.
 */
export async function pedir<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const tieneCuerpo = opciones.cuerpo !== undefined;
  const cabeceras: Record<string, string> = { 'X-Requested-With': 'coc' };
  if (tieneCuerpo) cabeceras['Content-Type'] = 'application/json';
  const respuesta = await fetch(`/api${ruta}`, {
    method: opciones.metodo ?? 'GET',
    headers: cabeceras,
    body: tieneCuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
    credentials: 'same-origin',
  });

  if (!respuesta.ok) {
    let mensaje = respuesta.statusText || 'Error de comunicación con la API';
    try {
      const cuerpo = (await respuesta.json()) as { mensaje?: string };
      if (cuerpo.mensaje) mensaje = cuerpo.mensaje;
    } catch {
      /* respuesta sin JSON */
    }
    if (respuesta.status === 401 && !ruta.startsWith('/auth/')) {
      window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }

  if (respuesta.status === 204) return undefined as T;
  const texto = await respuesta.text();
  return (texto ? JSON.parse(texto) : null) as T;
}
