/**
 * Errores de dominio. No saben nada de HTTP: la capa http los traduce a códigos.
 */
export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** El recurso solicitado no existe. */
export class NoEncontrado extends ErrorDeDominio {}

/** La operación choca con el estado actual (p. ej. ya hay una detención abierta). */
export class Conflicto extends ErrorDeDominio {}

/** Los datos no cumplen una regla de negocio. */
export class DatosInvalidos extends ErrorDeDominio {}

/** No hay sesión válida. */
export class NoAutenticado extends ErrorDeDominio {}

/** Hay sesión, pero no tiene permiso para esta acción. */
export class Prohibido extends ErrorDeDominio {}

/** Demasiados intentos (p. ej. inicio de sesión). */
export class DemasiadosIntentos extends ErrorDeDominio {}
