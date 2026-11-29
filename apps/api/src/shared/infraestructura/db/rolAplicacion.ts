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
  await dueno.consultar(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${ROL_APLICACION}') THEN
        CREATE ROLE ${ROL_APLICACION} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
      END IF;
    END $$;`);
  await dueno.consultar(
    `ALTER ROLE ${ROL_APLICACION} WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD ${literal}`,
  );
  await dueno.consultar(`
    GRANT USAGE ON SCHEMA public TO ${ROL_APLICACION};
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${ROL_APLICACION};
    GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO ${ROL_APLICACION};
    REVOKE ALL ON TABLE schema_migraciones FROM ${ROL_APLICACION};`);
}

/** Misma URL de conexión, pero con el rol de la aplicación. */
export function urlConRolAplicacion(urlDueno: string, contrasena: string): string {
  const url = new URL(urlDueno);
  url.username = ROL_APLICACION;
  url.password = contrasena;
  return url.toString();
}
