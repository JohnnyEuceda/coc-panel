import { z } from 'zod';
import type { Reloj } from '../../coc-panel.applications/comun/Reloj';
import { NoAutenticado } from '../../coc-panel.domain/comun/errores';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { AsegurarUsuarioGlobal, CambiarCentroActivo, CambiarContrasena, CerrarSesion, IniciarSesion, ValidarSesion } from '../../coc-panel.applications/acceso/CasosDeUsoAcceso';
import { HasherScrypt } from '../../coc-panel.infrastructure/seguridad/HasherScrypt';
import { RepositorioAccesoPg } from '../../coc-panel.infrastructure/acceso/RepositorioAccesoPg';
import { borrarCookieSesion, fijarCookieSesion } from '../seguridad/seguridadHttp';
import { esquemaLogin, esquemaCambio } from '../../coc-panel.applications/acceso/dtos';

export interface PiezasAcceso {
  readonly modulo: ModuloHttp;
  readonly validarSesion: ValidarSesion;
  readonly asegurarUsuarioGlobal: AsegurarUsuarioGlobal;
  readonly hasher: HasherScrypt;
}

/** Controlador "acceso": inicio y cierre de sesión, contraseña propia y centro activo. */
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
