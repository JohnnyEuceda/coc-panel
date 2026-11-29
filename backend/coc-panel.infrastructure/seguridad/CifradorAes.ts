import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { Cifrador } from '../../coc-panel.applications/comun/Cifrador';

const ALGORITMO = 'aes-256-gcm';
const VERSION = 'v1';

/**
 * AES-256-GCM (cifrado autenticado). Formato guardado:
 *   v1:<iv base64>:<tag base64>:<datos base64>
 * La clave (32 bytes) viene de CLAVE_CIFRADO en el .env, en base64 o hex.
 * Si se pierde la clave, las contraseñas guardadas no se pueden recuperar.
 */
export class CifradorAes implements Cifrador {
  private readonly clave: Buffer;

  constructor(claveTexto: string) {
    const clave = /^[0-9a-f]{64}$/i.test(claveTexto) ? Buffer.from(claveTexto, 'hex') : Buffer.from(claveTexto, 'base64');
    if (clave.length !== 32) {
      throw new Error('CLAVE_CIFRADO debe tener 32 bytes (64 caracteres hex o base64 de 32 bytes).');
    }
    this.clave = clave;
  }

  cifrar(textoPlano: string): string {
    const iv = randomBytes(12);
    const cifra = createCipheriv(ALGORITMO, this.clave, iv);
    const datos = Buffer.concat([cifra.update(textoPlano, 'utf8'), cifra.final()]);
    const tag = cifra.getAuthTag();
    return [VERSION, iv.toString('base64'), tag.toString('base64'), datos.toString('base64')].join(':');
  }

  descifrar(textoCifrado: string): string {
    const [version, iv, tag, datos] = textoCifrado.split(':');
    if (version !== VERSION || !iv || !tag || !datos) throw new Error('Formato de dato cifrado desconocido.');
    const descifra = createDecipheriv(ALGORITMO, this.clave, Buffer.from(iv, 'base64'));
    descifra.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([descifra.update(Buffer.from(datos, 'base64')), descifra.final()]).toString('utf8');
  }
}
