import type { FastifyInstance } from 'fastify';
import type { Entorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { relojDelSistema } from '../coc-panel.applications/comun/Reloj';
import { crearBaseDeDatos, type BaseDeDatos } from '../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { CifradorAes } from '../coc-panel.infrastructure/seguridad/CifradorAes';
import type { ModuloHttp } from './comun/ModuloHttp';
import { crearServidor } from './servidor';
import { crearModuloAcceso } from './controladores/acceso';
import { crearModuloCatalogos } from './controladores/catalogos';
import { crearModuloCentros } from './controladores/centros';
import { crearModuloDetenciones } from './controladores/detenciones';
import { crearModuloEmpresas } from './controladores/empresas';
import { crearModuloEstadisticas } from './controladores/estadisticas';
import { crearModuloGrupos } from './controladores/grupos';
import { crearModuloMonitoreo } from './controladores/monitoreo';
import { crearModuloMotoristas } from './controladores/motoristas';
import { crearModuloPlanteles } from './controladores/planteles';
import { crearModuloProcesos } from './controladores/procesos';
import { crearModuloRoles } from './controladores/roles';
import { crearModuloUnidades } from './controladores/unidades';
import { crearModuloUsuarios } from './controladores/usuarios';
import { crearModuloViajes } from './controladores/viajes';

export interface Aplicacion {
  readonly app: FastifyInstance;
  readonly db: BaseDeDatos;
}

/**
 * Raíz de composición: el ÚNICO lugar donde se conectan las piezas concretas.
 * Recibe la URL del rol SIN privilegios (coc_app): Row Level Security siempre aplica.
 * Para agregar una funcionalidad nueva, súmala a "modulos" y agrega sus rutas a la
 * tabla de políticas (coc-panel.API/seguridad/politicas.ts); si no, solo el usuario
 * global podrá usarlas.
 */
export async function construirAplicacion(
  entorno: Entorno,
  urlAplicacion: string,
  maximoConexiones?: number,
): Promise<Aplicacion> {
  const reloj = relojDelSistema;
  const zona = entorno.ZONA_HORARIA;
  const cifrador = new CifradorAes(entorno.CLAVE_CIFRADO);
  const db = crearBaseDeDatos(urlAplicacion, { ssl: entorno.DB_SSL, ca: entorno.DB_CA_CERT, maximo: maximoConexiones });
  const acceso = crearModuloAcceso(db, reloj, entorno.COOKIE_SEGURA);

  const modulos: ModuloHttp[] = [
    acceso.modulo,
    crearModuloUsuarios(db, acceso.hasher),
    crearModuloRoles(db),
    crearModuloCentros(db),
    crearModuloProcesos(db),
    crearModuloGrupos(db),
    crearModuloEmpresas(db),
    crearModuloMotoristas(db, reloj),
    crearModuloUnidades(db, cifrador),
    crearModuloPlanteles(db),
    crearModuloCatalogos(db),
    crearModuloViajes(db, reloj, zona),
    crearModuloDetenciones(db, reloj),
    crearModuloMonitoreo(db),
    crearModuloEstadisticas(db, zona),
  ];

  const app = await crearServidor(modulos, {
    nivelLog: entorno.LOG_LEVEL,
    validarSesion: acceso.validarSesion,
    origenesPermitidos: entorno.ORIGENES_PERMITIDOS,
    https: entorno.COOKIE_SEGURA,
  });
  return { app, db };
}
