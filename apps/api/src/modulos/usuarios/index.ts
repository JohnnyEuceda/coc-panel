import { z } from 'zod';
import { NoAutenticado } from '../../shared/dominio/errores';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import type { HasherContrasenas } from '../acceso/dominio/Contrasena';
import type { UsuarioSesion } from '../acceso/dominio/Permisos';
import { GestionarUsuarios } from './aplicacion/CasosDeUsoUsuarios';
import { RepositorioUsuariosPg } from './infraestructura/RepositorioUsuariosPg';

const textoOpcional = (max: number) => z.string().max(max).nullable().default(null);

const esquemaUsuario = z.object({
  nombre1: z.string().max(40),
  nombre2: textoOpcional(40),
  apellido1: z.string().max(40),
  apellido2: textoOpcional(40),
  correo: z.string().max(160),
  telefono: textoOpcional(30),
  rolId: z.number().int().positive(),
  activo: z.boolean().default(true),
});

export function actorDe(request: { usuario: UsuarioSesion | null }): UsuarioSesion {
  if (!request.usuario) throw new NoAutenticado('Inicia sesión para continuar.');
  return request.usuario;
}

/** Vertical slice "usuarios": el equipo de un centro (operadores, gerentes, etc.). */
export function crearModuloUsuarios(db: BaseDeDatos, hasher: HasherContrasenas): ModuloHttp {
  const casos = new GestionarUsuarios(new RepositorioUsuariosPg(db), hasher);

  return {
    nombre: 'usuarios',
    registrar(app) {
      app.get('/usuarios', async (request) => casos.listar(actorDe(request)));

      // Lista corta para filtros "Monitoreado por" (cualquier usuario del centro).
      app.get('/operadores', async (request) => casos.operadores(actorDe(request)));

      app.post('/usuarios', async (request, reply) =>
        reply.status(201).send(await casos.crear(actorDe(request), esquemaUsuario.parse(request.body))),
      );

      app.put('/usuarios/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await casos.actualizar(actorDe(request), id, esquemaUsuario.parse(request.body));
        return reply.status(204).send();
      });

      app.post('/usuarios/:id/restablecer-contrasena', async (request) => {
        const { id } = esquemaParametroId.parse(request.params);
        return casos.restablecerContrasena(actorDe(request), id);
      });
    },
  };
}
