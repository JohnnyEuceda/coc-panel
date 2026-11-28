/** Error con el mensaje que devolvió la API. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
  ) {
    super(mensaje);
  }
}

/** Cliente HTTP mínimo hacia /api. Todas las features lo usan. */
export async function pedir<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const tieneCuerpo = opciones.cuerpo !== undefined;
  const respuesta = await fetch(`/api${ruta}`, {
    method: opciones.metodo ?? 'GET',
    headers: tieneCuerpo ? { 'Content-Type': 'application/json' } : undefined,
    body: tieneCuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
  });

  if (!respuesta.ok) {
    let mensaje = respuesta.statusText || 'Error de comunicación con la API';
    try {
      const cuerpo = (await respuesta.json()) as { mensaje?: string };
      if (cuerpo.mensaje) mensaje = cuerpo.mensaje;
    } catch {
      /* respuesta sin JSON */
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }

  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}
