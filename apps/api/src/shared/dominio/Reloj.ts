/**
 * Abstracción del tiempo. Permite probar reglas que dependen de "ahora"
 * sin depender del reloj real (Dependency Inversion).
 */
export interface Reloj {
  ahora(): Date;
}

export const relojDelSistema: Reloj = {
  ahora: () => new Date(),
};
