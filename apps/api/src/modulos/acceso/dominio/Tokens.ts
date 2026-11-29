import { createHash, randomBytes } from 'node:crypto';

/** Token de sesión: 256 bits aleatorios (solo viaja en la cookie httpOnly). */
export function generarTokenSesion(): string {
  return randomBytes(32).toString('base64url');
}

/** En la base se guarda solo el SHA-256 del token: una fuga de la base no expone sesiones. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Vigencia: 12 h sin uso (se renueva con cada petición) y máximo 7 días desde el inicio. */
export const INACTIVIDAD_MS = 12 * 60 * 60 * 1000;
export const VIGENCIA_MAXIMA_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Bloqueo de fuerza bruta (ventana de 15 min):
 *  - 5 fallos del MISMO correo desde la MISMA IP: frena al atacante sin
 *    bloquear a la persona real, que entra desde otro equipo/IP.
 *  - 50 fallos del mismo correo desde cualquier IP: ataque distribuido.
 *  - 30 fallos desde una IP (cualquier correo): prueba masiva de cuentas.
 */
export const VENTANA_INTENTOS_MS = 15 * 60 * 1000;
export const MAX_FALLOS_CORREO_IP = 5;
export const MAX_FALLOS_POR_CORREO = 50;
export const MAX_FALLOS_POR_IP = 30;
