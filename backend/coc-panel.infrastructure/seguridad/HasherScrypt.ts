import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import type { HasherContrasenas } from '../../coc-panel.applications/acceso/contratos';

/**
 * Cada cálculo usa ~128 MB de memoria a propósito (eso lo hace caro para un atacante).
 * Se limitan los cálculos simultáneos para que una avalancha de intentos de
 * inicio de sesión no agote la memoria del servidor (los demás esperan en cola).
 */
const MAX_SIMULTANEOS = 2;
let enCurso = 0;
const enEspera: Array<() => void> = [];

async function conTurno<T>(trabajo: () => Promise<T>): Promise<T> {
  if (enCurso >= MAX_SIMULTANEOS) await new Promise<void>((r) => enEspera.push(r));
  enCurso++;
  try {
    return await trabajo();
  } finally {
    enCurso--;
    enEspera.shift()?.();
  }
}

function scrypt(contrasena: string, sal: Buffer, largo: number, opciones: ScryptOptions): Promise<Buffer> {
  return conTurno(
    () =>
      new Promise<Buffer>((resolver, rechazar) =>
        scryptCb(contrasena, sal, largo, opciones, (error, derivada) => (error ? rechazar(error) : resolver(derivada))),
      ),
  );
}

/**
 * scrypt con los parámetros mínimos recomendados por OWASP (N=2^17, r=8, p=1).
 * Formato guardado: scrypt$N$r$p$<sal base64>$<hash base64>
 * (los parámetros van en el hash para poder subirlos en el futuro sin romper nada).
 */
export class HasherScrypt implements HasherContrasenas {
  constructor(
    private readonly N = 2 ** 17,
    private readonly r = 8,
    private readonly p = 1,
  ) {}

  async hashear(contrasena: string): Promise<string> {
    const sal = randomBytes(16);
    const hash = await scrypt(contrasena.normalize('NFKC'), sal, 32, this.opciones(this.N, this.r, this.p));
    return ['scrypt', this.N, this.r, this.p, sal.toString('base64'), hash.toString('base64')].join('$');
  }

  async verificar(contrasena: string, guardado: string): Promise<boolean> {
    const [algoritmo, n, r, p, sal, hash] = guardado.split('$');
    if (algoritmo !== 'scrypt' || !n || !r || !p || !sal || !hash) return false;
    const esperado = Buffer.from(hash, 'base64');
    const calculado = await scrypt(
      contrasena.normalize('NFKC'),
      Buffer.from(sal, 'base64'),
      esperado.length,
      this.opciones(Number(n), Number(r), Number(p)),
    );
    // Comparación en tiempo constante (evita ataques de tiempo).
    return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
  }

  private opciones(N: number, r: number, p: number): ScryptOptions {
    return { N, r, p, maxmem: 256 * 1024 * 1024 };
  }
}
