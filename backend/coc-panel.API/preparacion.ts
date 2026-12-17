import path from 'node:path';
import type { Entorno } from '../coc-panel.infrastructure/configuracion/entorno';
import { relojDelSistema } from '../coc-panel.applications/comun/Reloj';
import { crearBaseDeDatos } from '../coc-panel.infrastructure/persistencia/BaseDeDatos';
import { conContexto } from '../coc-panel.infrastructure/persistencia/contexto';
import { asegurarRolAplicacion } from '../coc-panel.infrastructure/persistencia/rolAplicacion';
import { migrar } from '../coc-panel.infrastructure/persistencia/migraciones';
import { crearModuloAcceso } from './controladores/acceso';

/**
 * Prepara la base con el DUEÑO: migraciones, rol sin privilegios (coc_app)
 * y usuario global. En Docker corre en cada arranque; en la nube (Vercel)
 * se corre una vez por despliegue con `npm run preparar`, porque una función
 * serverless no debe migrar ni tener la credencial del dueño.
 */
export async function prepararBase(entorno: Entorno): Promise<void> {
  if (!entorno.DB_APP_PASSWORD) {
    throw new Error('Falta DB_APP_PASSWORD (contraseña del rol coc_app).');
  }
  const conexion = { ssl: entorno.DB_SSL, ca: entorno.DB_CA_CERT } as const;
  const dueno = crearBaseDeDatos(entorno.DATABASE_URL, { ...conexion, maximo: 2 });
  try {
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
      await asegurarRolAplicacion(dueno, entorno.DB_APP_PASSWORD!);
      const piezas = crearModuloAcceso(dueno, relojDelSistema, entorno.COOKIE_SEGURA);
      const resultado = await piezas.asegurarUsuarioGlobal.ejecutar(entorno.ADMIN_CORREO, entorno.ADMIN_CONTRASENA);
      if (resultado === 'creado') {
        console.log(`[acceso] Usuario global creado (${entorno.ADMIN_CORREO}). Deberá cambiar la contraseña al entrar.`);
      }
    });
  } finally {
    await dueno.cerrar();
  }
}
