import path from 'node:path';
import { leerEntorno } from './config/entorno';
import { relojDelSistema } from './shared/dominio/Reloj';
import { crearBaseDeDatos } from './shared/infraestructura/db/BaseDeDatos';
import { CifradorAes } from './shared/infraestructura/CifradorAes';
import { migrar } from './shared/infraestructura/db/migraciones';
import type { ModuloHttp } from './shared/http/ModuloHttp';
import { crearServidor } from './servidor';
import { crearModuloCatalogos } from './modulos/catalogos';
import { crearModuloDetenciones } from './modulos/detenciones';
import { crearModuloEmpresas } from './modulos/empresas';
import { crearModuloGrupos } from './modulos/grupos';
import { crearModuloMotoristas } from './modulos/motoristas';
import { crearModuloPlanteles } from './modulos/planteles';
import { crearModuloProcesos } from './modulos/procesos';
import { crearModuloResumen } from './modulos/resumen';
import { crearModuloUnidades } from './modulos/unidades';
import { crearModuloViajes } from './modulos/viajes';

/**
 * Raíz de composición: el ÚNICO lugar donde se conectan las piezas concretas.
 * Para agregar una funcionalidad nueva, crea su módulo en src/modulos/<nombre>
 * y súmalo a la lista "modulos".
 */
async function iniciar(): Promise<void> {
  const entorno = leerEntorno();
  const db = crearBaseDeDatos(entorno.DATABASE_URL);
  const reloj = relojDelSistema;
  const zona = entorno.ZONA_HORARIA;
  const cifrador = new CifradorAes(entorno.CLAVE_CIFRADO);

  await migrar(
    db,
    {
      directorioMigraciones: path.resolve(entorno.MIGRATIONS_DIR),
      directorioSemillas: path.resolve(entorno.SEEDS_DIR),
      cargarDemo: entorno.CARGAR_DATOS_DEMO,
    },
    (mensaje) => console.log(`[migraciones] ${mensaje}`),
  );

  const modulos: ModuloHttp[] = [
    crearModuloProcesos(db),
    crearModuloGrupos(db),
    crearModuloEmpresas(db),
    crearModuloMotoristas(db, reloj),
    crearModuloUnidades(db, cifrador),
    crearModuloPlanteles(db),
    crearModuloCatalogos(db),
    crearModuloViajes(db, reloj, zona),
    crearModuloDetenciones(db, reloj),
    crearModuloResumen(db, zona),
  ];

  const app = await crearServidor(modulos, { nivelLog: entorno.LOG_LEVEL });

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
