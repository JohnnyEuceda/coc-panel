import path from 'node:path';
import { leerEntorno } from './config/entorno';
import { relojDelSistema } from './shared/dominio/Reloj';
import { crearBaseDeDatos } from './shared/infraestructura/db/BaseDeDatos';
import { conContexto } from './shared/infraestructura/db/contexto';
import { asegurarRolAplicacion, urlConRolAplicacion } from './shared/infraestructura/db/rolAplicacion';
import { CifradorAes } from './shared/infraestructura/CifradorAes';
import { migrar } from './shared/infraestructura/db/migraciones';
import type { ModuloHttp } from './shared/http/ModuloHttp';
import { crearServidor } from './servidor';
import { crearModuloAcceso } from './modulos/acceso';
import { crearModuloCatalogos } from './modulos/catalogos';
import { crearModuloCentros } from './modulos/centros';
import { crearModuloDetenciones } from './modulos/detenciones';
import { crearModuloEmpresas } from './modulos/empresas';
import { crearModuloEstadisticas } from './modulos/estadisticas';
import { crearModuloGrupos } from './modulos/grupos';
import { crearModuloMonitoreo } from './modulos/monitoreo';
import { crearModuloMotoristas } from './modulos/motoristas';
import { crearModuloPlanteles } from './modulos/planteles';
import { crearModuloProcesos } from './modulos/procesos';
import { crearModuloRoles } from './modulos/roles';
import { crearModuloUnidades } from './modulos/unidades';
import { crearModuloUsuarios } from './modulos/usuarios';
import { crearModuloViajes } from './modulos/viajes';

/**
 * Raíz de composición: el ÚNICO lugar donde se conectan las piezas concretas.
 * Para agregar una funcionalidad nueva, crea su módulo en src/modulos/<nombre>,
 * súmalo a la lista "modulos" y agrega sus rutas a la tabla de políticas
 * (modulos/acceso/http/politicas.ts); si no, solo el usuario global podrá usarlas.
 */
async function iniciar(): Promise<void> {
  const entorno = leerEntorno();
  const reloj = relojDelSistema;
  const zona = entorno.ZONA_HORARIA;
  const cifrador = new CifradorAes(entorno.CLAVE_CIFRADO);

  // 1. Con el DUEÑO de la base: migraciones, rol sin privilegios y usuario global.
  const dueno = crearBaseDeDatos(entorno.DATABASE_URL);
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
  const db = crearBaseDeDatos(urlConRolAplicacion(entorno.DATABASE_URL, entorno.DB_APP_PASSWORD));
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

  const app = await crearServidor(modulos, { nivelLog: entorno.LOG_LEVEL, validarSesion: acceso.validarSesion });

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
