/**
 * Cifrado reversible para datos sensibles que hay que volver a mostrar
 * (p. ej. la contraseña de una plataforma GPS). El dominio solo conoce
 * este contrato; la implementación vive en infraestructura.
 */
export interface Cifrador {
  cifrar(textoPlano: string): string;
  descifrar(textoCifrado: string): string;
}
