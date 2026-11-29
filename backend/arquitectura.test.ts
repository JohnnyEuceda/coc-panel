import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Regla de dependencias de Clean Architecture (se revisa en cada build):
 *
 *   coc-panel.API ──► coc-panel.infrastructure ──► coc-panel.applications ──► coc-panel.domain
 *        └──────────────────────────────────────────────►┘
 *
 *  - domain:          entidades y reglas puras. No conoce a nadie ni librerías externas.
 *  - applications:    casos de uso (features), contratos (interfaces), DTOs y validación.
 *  - infrastructure:  PostgreSQL, repositorios, cifrado, configuración. Implementa los contratos.
 *  - API:             controladores HTTP, seguridad y composición (arma todo).
 */
const CAPAS = {
  'coc-panel.domain': { capas: ['coc-panel.domain'], paquetes: [] as string[] },
  'coc-panel.applications': { capas: ['coc-panel.domain', 'coc-panel.applications'], paquetes: ['zod'] },
  'coc-panel.infrastructure': {
    capas: ['coc-panel.domain', 'coc-panel.applications', 'coc-panel.infrastructure'],
    paquetes: ['pg', 'zod'],
  },
  'coc-panel.API': {
    capas: ['coc-panel.domain', 'coc-panel.applications', 'coc-panel.infrastructure', 'coc-panel.API'],
    paquetes: ['fastify', 'zod', 'vitest'],
  },
} as const;

type Capa = keyof typeof CAPAS;

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const ruta = path.join(dir, n);
    return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith('.ts') ? [ruta] : [];
  });
}

function importsDe(ruta: string): string[] {
  const texto = readFileSync(ruta, 'utf8');
  return [...texto.matchAll(/^(?:import|export)[^'"]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]!);
}

describe('arquitectura en capas', () => {
  for (const capa of Object.keys(CAPAS) as Capa[]) {
    it(`${capa} solo depende de lo permitido`, () => {
      const raiz = path.join(__dirname, capa);
      const violaciones: string[] = [];
      for (const archivo of archivos(raiz)) {
        for (const spec of importsDe(archivo)) {
          if (spec.startsWith('node:')) continue;
          if (spec.startsWith('.')) {
            const destino = path.relative(__dirname, path.resolve(path.dirname(archivo), spec)).split(path.sep)[0]!;
            if (!(CAPAS[capa].capas as readonly string[]).includes(destino)) {
              violaciones.push(`${path.relative(__dirname, archivo)} → ${destino}`);
            }
          } else {
            const paquete = spec.split('/')[0]!;
            const esPrueba = archivo.endsWith('.test.ts') && paquete === 'vitest';
            if (!esPrueba && !(CAPAS[capa].paquetes as readonly string[]).includes(paquete)) {
              violaciones.push(`${path.relative(__dirname, archivo)} → paquete "${paquete}"`);
            }
          }
        }
      }
      expect(violaciones).toEqual([]);
    });
  }

  it('el SQL solo vive en coc-panel.infrastructure', () => {
    const conSql = (['coc-panel.domain', 'coc-panel.applications', 'coc-panel.API'] as const)
      .flatMap((capa) => archivos(path.join(__dirname, capa)))
      .filter((a) => /\.consultar\s*[<(]|\.transaccion\s*\(|\bSELECT\b[\s\S]*\bFROM\b/.test(readFileSync(a, 'utf8')))
      .map((a) => path.relative(__dirname, a));
    expect(conSql).toEqual([]);
  });
});
