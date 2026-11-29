import { z } from 'zod';
import type { Reloj } from '../../shared/dominio/Reloj';
import type { BaseDeDatos } from '../../shared/infraestructura/db/BaseDeDatos';
import { esquemaParametroId, idPositivo, listaIds } from '../../shared/http/esquemas';
import type { ModuloHttp } from '../../shared/http/ModuloHttp';
import {
  ActualizarMotorista,
  BloquearMotorista,
  CrearMotorista,
  EliminarMotorista,
  HistorialBloqueos,
  LevantarBloqueoMotorista,
  ListarMotoristas,
} from './aplicacion/CasosDeUsoMotoristas';
import { ConsultaEmpresasPg, RepositorioMotoristasPg } from './infraestructura/RepositorioMotoristasPg';

const esquemaMotorista = z.object({
  nombre1: z.string(),
  nombre2: z.string().nullable().default(null),
  apellido1: z.string(),
  apellido2: z.string().nullable().default(null),
  dni: z.string(),
  telefono: z.string(),
  empresaId: idPositivo,
  procesoIds: listaIds,
  activo: z.boolean().default(true),
  comentarios: z.string().max(2000).nullable().default(null),
});

/** Vertical slice "motoristas": registro, procesos autorizados y lista negra. */
export function crearModuloMotoristas(db: BaseDeDatos, reloj: Reloj): ModuloHttp {
  const repositorio = new RepositorioMotoristasPg(db);
  const empresas = new ConsultaEmpresasPg(db);
  const listar = new ListarMotoristas(repositorio);
  const crear = new CrearMotorista(repositorio, empresas);
  const actualizar = new ActualizarMotorista(repositorio, empresas);
  const eliminar = new EliminarMotorista(repositorio);
  const bloquear = new BloquearMotorista(repositorio, reloj);
  const levantar = new LevantarBloqueoMotorista(repositorio, reloj);
  const historial = new HistorialBloqueos(repositorio);

  return {
    nombre: 'motoristas',
    registrar(app) {
      app.get('/motoristas', async () => listar.ejecutar());

      app.post('/motoristas', async (request, reply) =>
        reply.status(201).send(await crear.ejecutar(esquemaMotorista.parse(request.body))),
      );

      app.put('/motoristas/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await actualizar.ejecutar(id, esquemaMotorista.parse(request.body));
        return reply.status(204).send();
      });

      app.delete('/motoristas/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });

      app.post('/motoristas/:id/lista-negra', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const { motivo } = z.object({ motivo: z.string() }).parse(request.body);
        await bloquear.ejecutar(id, motivo);
        return reply.status(204).send();
      });

      app.post('/motoristas/:id/lista-negra/levantar', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const { nota } = z.object({ nota: z.string().nullable().default(null) }).parse(request.body ?? {});
        await levantar.ejecutar(id, nota);
        return reply.status(204).send();
      });

      app.get('/motoristas/:id/lista-negra', async (request) => {
        const { id } = esquemaParametroId.parse(request.params);
        return historial.ejecutar(id);
      });
    },
  };
}
