import { describe, expect, it } from 'vitest';
import { CifradorAes } from './CifradorAes';

const clave = 'a'.repeat(64); // 32 bytes en hex (solo para la prueba)

describe('CifradorAes', () => {
  it('cifra y descifra; el texto cifrado no contiene el original', () => {
    const c = new CifradorAes(clave);
    const cifrado = c.cifrar('Clave$ecreta 2026');
    expect(cifrado).not.toContain('Clave');
    expect(cifrado.startsWith('v1:')).toBe(true);
    expect(c.descifrar(cifrado)).toBe('Clave$ecreta 2026');
  });

  it('usa un vector distinto cada vez y detecta manipulación', () => {
    const c = new CifradorAes(clave);
    expect(c.cifrar('x')).not.toBe(c.cifrar('x'));
    const partes = c.cifrar('dato').split(':');
    partes[3] = Buffer.from('otro').toString('base64');
    expect(() => c.descifrar(partes.join(':'))).toThrow();
  });

  it('rechaza claves de largo incorrecto', () => {
    expect(() => new CifradorAes('corta')).toThrow('32 bytes');
  });
});
