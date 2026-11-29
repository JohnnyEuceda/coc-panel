import { z } from 'zod';
import type { Reloj } from '../../shared/dominio/Reloj';
import { NoAutenticado } from '../../shared/dominio/errores';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  AsegurarUsuarioGlobal,
  CambiarCentroActivo,
  CambiarContrasena,
  CerrarSesion,
  IniciarSesion,
  ValidarSesion,
} from './aplicacion/CasosDeUsoAcceso';
import { HasherScrypt } from './infraestructura/HasherScrypt';
import { RepositorioAccesoPg } from './infraestructura/RepositorioAccesoPg';
import { borrarCookieSesion, fijarCookieSesion } from './http/seguridadHttp';

const esquemaLogin = z.object({
  correo: z.string().trim().min(3).max(160),
  contrasena: z.string().min(1).max(128),
});

const esquemaCambio = z.object({
  actual: z.string().min(1).max(128),
  nueva: z.string().min(1).max(128),
});

export interface PiezasAcceso {
  readonly modulo: ModuloHttp;
  readonly validarSesion: ValidarSesion;
  readonly asegurarUsuarioGlobal: AsegurarUsuarioGlobal;
  readonly hasher: HasherScrypt;
}

/** Vertical slice "acceso": inicio y cierre de sesión, contraseña propia y centro activo. */
export function crearModuloAcceso(db: BaseDeDatos, reloj: Reloj, cookieSegura: boolean): PiezasAcceso {
  const repo = new RepositorioAccesoPg(db);
  const hasher = new HasherScrypt();
  const iniciar = new IniciarSesion(repo, hasher, reloj);
  const validarSesion = new ValidarSesion(repo, reloj);
  const cerrar = new CerrarSesion(repo);
  const cambiarContrasena = new CambiarContrasena(repo, hasher);
  const cambiarCentro = new CambiarCentroActivo(repo);

  const modulo: ModuloHttp = {
    nombre: 'acceso',
    registrar(app) {
      app.post('/auth/login', async (request, reply) => {
        const { correo, contrasena } = esquemaLogin.parse(request.body);
        const { token } = await iniciar.ejecutar(correo, contrasena, request.ip, request.headers['user-agent'] ?? '');
        fijarCookieSesion(reply, token, cookieSegura);
        return reply.send(await validarSesion.ejecutar(token));
      });

      app.post('/auth/logout', async (request, reply) => {
        if (request.tokenSesion) await cerrar.ejecutar(request.tokenSesion);
        borrarCookieSesion(reply, cookieSegura);
        return reply.status(204).send();
      });

      app.get('/auth/sesion', async (request) => request.usuario);

      app.post('/auth/cambiar-contrasena', async (request, reply) => {
        const { actual, nueva } = esquemaCambio.parse(request.body);
        if (!request.usuario || !request.tokenSesion) throw new NoAutenticado('Inicia sesión para continuar.');
        await cambiarContrasena.ejecutar(request.usuario, request.tokenSesion, actual, nueva);
        return reply.send(await validarSesion.ejecutar(request.tokenSesion));
      });

      app.post('/auth/centro-activo', async (request, reply) => {
        const { centroId } = z.object({ centroId: z.number().int().positive() }).parse(request.body);
        if (!request.tokenSesion) throw new NoAutenticado('Inicia sesión para continuar.');
        await cambiarCentro.ejecutar(request.tokenSesion, centroId);
        return reply.send(await validarSesion.ejecutar(request.tokenSesion));
      });
    },
  };

  return { modulo, validarSesion, asegurarUsuarioGlobal: new AsegurarUsuarioGlobal(repo, hasher), hasher };
}
