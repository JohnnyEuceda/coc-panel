import { CasosCatalogoSimple } from '../../coc-panel.applications/catalogoSimple/CatalogoSimple';
import { RepositorioCatalogoSimplePg } from '../../coc-panel.infrastructure/catalogoSimple/RepositorioCatalogoSimplePg';
import { registrarRutasCatalogoSimple } from '../comun/CatalogoSimple';
import type { BaseDeDatos } from '../../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { esquemaParametroId, esquemaActivo } from '../../coc-panel.applications/comun/esquemas';
import type { ModuloHttp } from '../comun/ModuloHttp';
import type { Cifrador } from '../../coc-panel.applications/comun/Cifrador';
import { tienePermiso, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import { ActualizarUnidad, CambiarEstadoUnidad, CrearUnidad, EliminarUnidad, ListarUnidades, ObtenerAccesoGpsUnidad } from '../../coc-panel.applications/unidades/CasosDeUsoUnidades';
import { ConsultaEmpresasUnidadPg, RepositorioUnidadesPg } from '../../coc-panel.infrastructure/unidades/RepositorioUnidadesPg';
import { esquemaUnidad } from '../../coc-panel.applications/unidades/dtos';

/** Controlador "unidades": vehículos con su tipo, empresa y proceso; y los tipos de unidad. */
export function crearModuloUnidades(db: BaseDeDatos, cifrador: Cifrador): ModuloHttp {
  const repositorio = new RepositorioUnidadesPg(db, cifrador);
  const accesoGps = new ObtenerAccesoGpsUnidad(repositorio);
  const empresas = new ConsultaEmpresasUnidadPg(db);
  const listar = new ListarUnidades(repositorio);
  const crear = new CrearUnidad(repositorio, empresas);
  const actualizar = new ActualizarUnidad(repositorio, empresas);
  const eliminar = new EliminarUnidad(repositorio);
  const cambiarEstado = new CambiarEstadoUnidad(repositorio, empresas);
  const tipos = new CasosCatalogoSimple(
    new RepositorioCatalogoSimplePg(db, { tabla: 'tipo_unidad', tablaUso: 'unidad', columnaUso: 'tipo_unidad_id' }),
    'El tipo de unidad',
  );

  return {
    nombre: 'unidades',
    registrar(app) {
      app.get('/unidades', async () => listar.ejecutar());
      // Solo para el formulario de edición: devuelve la contraseña descifrada.
      app.get('/unidades/:id/acceso-gps', async (request) => {
        const { id } = esquemaParametroId.parse(request.params);
        return accesoGps.ejecutar(id);
      });
      // Sin el permiso de acceso GPS no se pueden ver NI cambiar esas credenciales.
      const puedeGps = (u: UsuarioSesion | null) => !!u && tienePermiso(u, 'unidades.acceso_gps');
      app.post('/unidades', async (request, reply) => {
        const datos = esquemaUnidad.parse(request.body);
        const gps = puedeGps(request.usuario) ? datos.gps : { plataforma: null, usuario: null, contrasena: null };
        return reply.status(201).send(await crear.ejecutar({ ...datos, gps }));
      });
      app.put('/unidades/:id/activo', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await cambiarEstado.ejecutar(id, esquemaActivo.parse(request.body).activo);
        return reply.status(204).send();
      });
      app.put('/unidades/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        const datos = esquemaUnidad.parse(request.body);
        const gps = puedeGps(request.usuario) ? datos.gps : await accesoGps.ejecutar(id);
        await actualizar.ejecutar(id, { ...datos, gps });
        return reply.status(204).send();
      });
      app.delete('/unidades/:id', async (request, reply) => {
        const { id } = esquemaParametroId.parse(request.params);
        await eliminar.ejecutar(id);
        return reply.status(204).send();
      });
      registrarRutasCatalogoSimple(app, '/tipos-unidad', tipos);
    },
  };
}
