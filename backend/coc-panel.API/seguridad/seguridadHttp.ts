import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { NoAutenticado, Prohibido } from '../../coc-panel.domain/comun/errores';
import { conContexto } from '../../coc-panel.infrastructure/persistencia/contexto';
import type { UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import { VIGENCIA_MAXIMA_MS } from '../../coc-panel.domain/acceso/Tokens';
import type { ValidarSesion } from '../../coc-panel.applications/acceso/CasosDeUsoAcceso';
import { decidirAcceso } from './politicas';

declare module 'fastify' {
  interface FastifyRequest {
    usuario: UsuarioSesion | null;
    tokenSesion: string | null;
  }
}

export const NOMBRE_COOKIE = 'coc_sesion';
const PREFIJO_API = '/api';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

function leerCookie(request: FastifyRequest, nombre: string): string | null {
  const cabecera = request.headers.cookie;
  if (!cabecera) return null;
  for (const parte of cabecera.split(';')) {
    const [clave, ...valor] = parte.trim().split('=');
    if (clave === nombre) return decodeURIComponent(valor.join('='));
  }
  return null;
}

/** Cookie de sesión: httpOnly (JS no la lee), SameSite=Strict (anti-CSRF) y Secure en HTTPS. */
export function fijarCookieSesion(reply: FastifyReply, token: string, segura: boolean): void {
  const atributos = [
    `${NOMBRE_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(VIGENCIA_MAXIMA_MS / 1000)}`,
  ];
  if (segura) atributos.push('Secure');
  reply.header('Set-Cookie', atributos.join('; '));
}

export function borrarCookieSesion(reply: FastifyReply, segura: boolean): void {
  const atributos = [`${NOMBRE_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (segura) atributos.push('Secure');
  reply.header('Set-Cookie', atributos.join('; '));
}

/**
 * Seguridad de todas las rutas:
 *  1. onRequest: identifica al usuario por la cookie de sesión.
 *  2. preHandler: anti-CSRF en métodos que modifican, permiso según la tabla
 *     de políticas y, por último, ejecuta el resto de la petición dentro del
 *     contexto del usuario (centro activo) para que RLS filtre los datos.
 */
export function registrarSeguridad(
  app: FastifyInstance,
  validarSesion: ValidarSesion,
  origenesPermitidos: readonly string[] = [],
): void {
  const permitidos = new Set(origenesPermitidos.map((o) => o.toLowerCase()));
  /** Origen válido = sin Origin (misma página), el mismo host, o uno de la lista. */
  const esOrigenValido = (origen: string | undefined, host: string | undefined): boolean => {
    if (!origen) return true;
    try {
      const url = new URL(origen);
      return url.host === host || permitidos.has(url.origin.toLowerCase());
    } catch {
      return false;
    }
  };

  app.decorateRequest('usuario', null);
  app.decorateRequest('tokenSesion', null);

  app.addHook('onRequest', async (request) => {
    const token = leerCookie(request, NOMBRE_COOKIE);
    if (!token || token.length > 200) return;
    request.tokenSesion = token;
    request.usuario = await validarSesion.ejecutar(token);
  });

  app.addHook('preHandler', (request, _reply, done) => {
    const ruta = (request.routeOptions.url ?? '').replace(PREFIJO_API, '') || '/';
    const clave = `${request.method} ${ruta}`;

    // Anti-CSRF: cabecera propia (obliga a "preflight" entre sitios) y origen autorizado.
    if (!METODOS_SEGUROS.has(request.method)) {
      const valido = esOrigenValido(request.headers.origin, request.headers.host);
      if (request.headers['x-requested-with'] !== 'coc' || !valido) {
        return done(new Prohibido('Solicitud rechazada por seguridad (origen no válido).'));
      }
    }

    const decision = decidirAcceso(clave, request.usuario);
    if (decision === 'no-autenticado') return done(new NoAutenticado('Inicia sesión para continuar.'));
    if (decision === 'debe-cambiar-contrasena') return done(new Prohibido('Debes cambiar tu contraseña antes de continuar.'));
    if (decision === 'prohibido') return done(new Prohibido('No tienes permiso para esta acción.'));

    const u = request.usuario;
    if (!u) return done();
    // El resto de la petición corre con el contexto del usuario (RLS por centro).
    conContexto({ centroId: u.centroActivo.id, usuarioId: u.id }, () => done());
  });
}
