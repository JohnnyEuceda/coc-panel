import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { BaseDeDatos } from './BaseDeDatos';

interface Registro {
  nombre: string;
}

async function archivosSql(directorio: string): Promise<string[]> {
  try {
    const archivos = await readdir(directorio);
    return archivos.filter((a) => a.endsWith('.sql')).sort();
  } catch {
    return [];
  }
}

/**
 * Aplica, en orden y una sola vez, los .sql de un directorio.
 * Lleva el control en la tabla schema_migraciones con un prefijo por tipo
 * ("migracion:" o "semilla:"), así el esquema crece sin perder datos.
 */
async function aplicar(
  db: BaseDeDatos,
  directorio: string,
  prefijo: 'migracion' | 'semilla',
  log: (mensaje: string) => void,
): Promise<void> {
  await db.consultar(`
    CREATE TABLE IF NOT EXISTS schema_migraciones (
      nombre       VARCHAR(200) PRIMARY KEY,
      aplicada_en  TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

  const aplicadas = new Set(
    (await db.consultar<Registro>('SELECT nombre FROM schema_migraciones')).map((r) => r.nombre),
  );

  for (const archivo of await archivosSql(directorio)) {
    const nombre = `${prefijo}:${archivo}`;
    if (aplicadas.has(nombre)) continue;

    const sql = await readFile(path.join(directorio, archivo), 'utf8');
    await db.transaccion(async (tx) => {
      await tx.consultar(sql);
      await tx.consultar('INSERT INTO schema_migraciones (nombre) VALUES ($1)', [nombre]);
    });
    log(`Aplicada ${nombre}`);
  }
}

export async function migrar(
  db: BaseDeDatos,
  opciones: { directorioMigraciones: string; directorioSemillas: string; cargarDemo: boolean },
  log: (mensaje: string) => void,
): Promise<void> {
  await aplicar(db, opciones.directorioMigraciones, 'migracion', log);
  if (opciones.cargarDemo) {
    await aplicar(db, opciones.directorioSemillas, 'semilla', log);
  }
}
