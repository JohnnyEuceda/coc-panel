import { randomInt } from 'node:crypto';
import { DatosInvalidos } from '../../../shared/dominio/errores';

export const LARGO_MINIMO = 10;
const LARGO_MAXIMO = 128;

/**
 * Política de contraseñas (alineada con NIST 800-63B / OWASP): largo mínimo,
 * sin reglas absurdas, pero al menos una letra y un número.
 */
export function validarContrasenaNueva(contrasena: string, correo?: string): void {
  if (contrasena.length < LARGO_MINIMO) {
    throw new DatosInvalidos(`La contraseña debe tener al menos ${LARGO_MINIMO} caracteres.`);
  }
  if (contrasena.length > LARGO_MAXIMO) throw new DatosInvalidos('La contraseña es demasiado larga.');
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(contrasena) || !/\d/.test(contrasena)) {
    throw new DatosInvalidos('La contraseña debe tener al menos una letra y un número.');
  }
  if (correo && contrasena.toLowerCase().includes(correo.split('@')[0]!.toLowerCase())) {
    throw new DatosInvalidos('La contraseña no puede contener tu usuario de correo.');
  }
}

/** Contraseña temporal legible (sin caracteres confusos como 0/O o 1/l). */
export function generarContrasenaTemporal(largo = 14): string {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const numeros = '23456789';
  const todos = letras + numeros;
  const caracteres = [letras[randomInt(letras.length)]!, numeros[randomInt(numeros.length)]!];
  while (caracteres.length < largo) caracteres.push(todos[randomInt(todos.length)]!);
  // Mezcla (Fisher-Yates con aleatoriedad criptográfica)
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [caracteres[i], caracteres[j]] = [caracteres[j]!, caracteres[i]!];
  }
  return caracteres.join('');
}

/** Puerto para hashear contraseñas (implementación: scrypt). */
export interface HasherContrasenas {
  hashear(contrasena: string): Promise<string>;
  verificar(contrasena: string, hash: string): Promise<boolean>;
}
