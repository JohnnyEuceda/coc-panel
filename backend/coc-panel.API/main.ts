import path from 'node:path';
import { leerEntorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { relojDelSistema } from '../coc-panel.applications/comun/Reloj';
import { crearBaseDeDatos } from '../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { conContexto } from '../coc-panel.infrastructure/persistencia/contexto';
import { asegurarRolAplicacion, urlConRolAplicacion } from '../coc-panel.infrastructure/persistencia/rolAplicacion';
import { CifradorAes } from '../coc-panel.infrastructure/seguridad/CifradorAes';
import { migrar } from '../coc-panel.infrastructure/persistencia/migraciones';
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

/**
 * Raíz de composición: el ÚNICO lugar donde se conectan las piezas concretas.
 * Para agregar una funcionalidad nueva, crea su módulo en src/modulos/<nombre>,
 * súmalo a la lista "modulos" y agrega sus rutas a la tabla de políticas
 * (coc-panel.API/seguridad/politicas.ts); si no, solo el usuario global podrá usarlas.
 */
async function iniciar(): Promise<void> {
  const entorno = leerEntorno();
  const reloj = relojDelSistema;
  const zona = entorno.ZONA_HORARIA;
  const cifrador = new CifradorAes(entorno.CLAVE_CIFRADO);

  // 1. Con el DUEÑO de la base: migraciones, rol sin privilegios y usuario global.
  const conexion = { ssl: entorno.DB_SSL, ca: entorno.DB_CA_CERT } as const;
  const dueno = crearBaseDeDatos(entorno.DATABASE_URL, { ...conexion, maximo: 2 });
  await conContexto({ sistema: true, centroId: 1 }, async () => {
    await migrar(
      dueno,
      {
        directorioMigraciones: path.resolve(entorno.MIGRATIONS_DIR),
        directorioSemillas: path.resolve(entorno.SEEDS_DIR),
        cargarDemo: entorno.CARGAR_DATOS_DEMO,
      },
      (mensaje) => console.log(`[migraciones] ${mensaje}`),
    );
    await asegurarRolAplicacion(dueno, entorno.DB_APP_PASSWORD);
    const piezas = crearModuloAcceso(dueno, reloj, entorno.COOKIE_SEGURA);
    const resultado = await piezas.asegurarUsuarioGlobal.ejecutar(entorno.ADMIN_CORREO, entorno.ADMIN_CONTRASENA);
    if (resultado === 'creado') {
      console.log(`[acceso] Usuario global creado (${entorno.ADMIN_CORREO}). Deberá cambiar la contraseña al entrar.`);
    }
  });
  await dueno.cerrar();

  // 2. La API atiende con el rol SIN privilegios: Row Level Security siempre aplica.
  const db = crearBaseDeDatos(urlConRolAplicacion(entorno.DATABASE_URL, entorno.DB_APP_PASSWORD), conexion);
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

  const apagar = async (senal: string) => {
    app.log.info(`Recibido ${senal}, cerrando...`);
    await app.close();
    await db.cerrar();
    process.exit(0);
  };
  process.on('SIGINT', () => void apagar('SIGINT'));
  process.on('SIGTERM', () => void apagar('SIGTERM'));

  await app.listen({ port: entorno.PORT, host: entorno.HOST });
}

iniciar().catch((error) => {
  console.error('No se pudo iniciar la API:', error);
  process.exit(1);
});
