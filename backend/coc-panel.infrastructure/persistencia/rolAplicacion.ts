import type { BaseDeDatos } from './BaseDeDatos';

export const ROL_APLICACION = 'coc_app';

/**
 * El dueño de la base (superusuario) se salta Row Level Security. Por eso la
 * API atiende las peticiones con un rol SIN privilegios especiales
 * (NOSUPERUSER, NOBYPASSRLS): aunque hubiera un error en el código, la base
 * no le entrega datos de otro centro.
 * Las migraciones sí corren con el dueño. Esto se ejecuta en cada arranque
 * (idempotente) y sincroniza la contraseña desde el .env.
 */
export async function asegurarRolAplicacion(dueno: BaseDeDatos, contrasena: string): Promise<void> {
  if (!/^[A-Za-z0-9_\-]{16,128}$/.test(contrasena)) {
    throw new Error('DB_APP_PASSWORD debe tener 16-128 caracteres (letras, números, - o _). iniciar.bat la genera.');
  }
  // Los comandos de roles no aceptan parámetros ($1): el valor ya fue validado arriba.
  const literal = `'${contrasena}'`;
  // Sin atributos especiales: por defecto NOSUPERUSER, NOBYPASSRLS, NOCREATEROLE, NOCREATEDB.
  // (En la nube el dueño no es superusuario y no puede ni mencionar esos atributos.)
  await dueno.consultar(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${ROL_APLICACION}') THEN
        CREATE ROLE ${ROL_APLICACION} LOGIN;
      END IF;
    END $$;`);
  await dueno.consultar(`ALTER ROLE ${ROL_APLICACION} WITH LOGIN PASSWORD ${literal}`);
  const [atributos] = await dueno.consultar<{ peligroso: boolean }>(
    `SELECT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb) AS peligroso FROM pg_roles WHERE rolname = $1`,
    [ROL_APLICACION],
  );
  if (atributos?.peligroso) {
    throw new Error(`El rol ${ROL_APLICACION} tiene privilegios especiales: RLS no protegería los datos. No se inicia.`);
  }
  await dueno.consultar(`
    GRANT USAGE ON SCHEMA public TO ${ROL_APLICACION};
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${ROL_APLICACION};
    GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO ${ROL_APLICACION};
    REVOKE ALL ON TABLE schema_migraciones FROM ${ROL_APLICACION};`);
}

/** Misma URL de conexión, pero con el rol de la aplicación. */
export function urlConRolAplicacion(urlDueno: string, contrasena: string): string {
  const url = new URL(urlDueno);
  // En Supabase el pooler exige "usuario.<proyecto>": se conserva el sufijo del proyecto.
  const punto = url.username.indexOf('.');
  url.username = punto >= 0 ? ROL_APLICACION + url.username.slice(punto) : ROL_APLICACION;
  url.password = contrasena;
  return url.toString();
}
