import { z } from 'zod';
import type { Reloj } from '../../coc-panel.applications/comun/Reloj';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId, esquemaActivo } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import { ActualizarMotorista, BloquearMotorista, CambiarEstadoMotorista, CrearMotorista, EliminarMotorista, HistorialBloqueos, LevantarBloqueoMotorista, ListarMotoristas } from '../../coc-panel.applications/motoristas/CasosDeUsoMotoristas';
import { ConsultaEmpresasPg, RepositorioMotoristasPg } from '../../coc-panel.infrastructure/motoristas/RepositorioMotoristasPg';
import { esquemaMotorista } from '../../coc-panel.applications/motoristas/dtos';

/** Controlador "motoristas": registro, procesos autorizados y lista negra. */
export function crearModuloMotoristas(db: BaseDeDatos, reloj: Reloj): ModuloHttp {
  const repositorio = new RepositorioMotoristasPg(db);
  const empresas = new ConsultaEmpresasPg(db);
  const listar = new ListarMotoristas(repositorio);
  const crear = new CrearMotorista(repositorio, empresas);
  const actualizar = new ActualizarMotorista(repositorio, empresas);
  const eliminar = new EliminarMotorista(repositorio);
  const cambiarEstado = new CambiarEstadoMotorista(repositorio, empresas);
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

      app.put('/motoristas/:id/activo', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await cambiarEstado.ejecutar(id, esquemaActivo.parse(request.body).activo);
        return reply.status(204).send();
      });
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
