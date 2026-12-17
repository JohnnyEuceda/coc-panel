import { z } from 'zod';

const esquemaEntorno = z.object({
  DATABASE_URL: z.string().trim().min(1, 'Falta DATABASE_URL'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  MIGRATIONS_DIR: z.string().default('../../db/migrations'),
  SEEDS_DIR: z.string().default('../../db/seeds'),
  CARGAR_DATOS_DEMO: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** Clave de 32 bytes (hex o base64) para cifrar contraseñas de plataformas GPS. */
  CLAVE_CIFRADO: z.string().trim().min(1, 'Falta CLAVE_CIFRADO en el .env (ejecuta iniciar.bat para generarla)'),
  /** Zona horaria para "hoy", "esta semana", filtros por fecha, etc. */
  ZONA_HORARIA: z.string().default('America/Tegucigalpa'),
  /** Contraseña del rol de base de datos sin privilegios con el que atiende la API (iniciar.bat la genera). */
  // Obligatoria para preparar la base (Docker y `npm run preparar`). En Vercel no se
  // carga: allí DATABASE_URL ya es la del rol coc_app.
  DB_APP_PASSWORD: z.string().min(1).optional(),
  /** Usuario global (solo se usan la primera vez, para crearlo). */
  ADMIN_CORREO: z.string().optional(),
  ADMIN_CONTRASENA: z.string().optional(),
  /** true cuando se sirve por HTTPS: la cookie de sesión solo viaja cifrada. */
  COOKIE_SEGURA: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** TLS hacia PostgreSQL: off (Docker local), require (nube), verify (con DB_CA_CERT). */
  DB_SSL: z.enum(['off', 'require', 'verify']).default('off'),
  DB_CA_CERT: z.string().optional(),
  /**
   * Orígenes web autorizados a llamar la API con la sesión (anti-CSRF), separados por coma.
   * Ej.: https://coc-panel.vercel.app. Vacío = solo el mismo host (Docker local con nginx).
   */
  ORIGENES_PERMITIDOS: z
    .string()
    .default('')
    .transform((s) =>
      s
        .split(',')
        .map((o) => o.trim().replace(/\/$/, ''))
        .filter(Boolean),
    )
    .pipe(z.array(z.string().url('Cada origen de ORIGENES_PERMITIDOS debe ser una URL (https://…)'))),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type Entorno = z.infer<typeof esquemaEntorno>;

/** Lee y valida las variables de entorno una sola vez al arrancar. */
export function leerEntorno(variables: NodeJS.ProcessEnv = process.env): Entorno {
  return esquemaEntorno.parse(variables);
}
