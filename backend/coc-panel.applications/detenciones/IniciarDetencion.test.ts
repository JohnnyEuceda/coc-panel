import { describe, expect, it } from 'vitest';
import { Conflicto, DatosInvalidos, NoEncontrado } from '../../coc-panel.domain/comun/errores';
import type { Detencion } from '../../coc-panel.domain/detenciones/Detencion';
import type { ConsultaViajes, RepositorioDetenciones } from './contratos';
import { IniciarDetencion } from './IniciarDetencion';

/** Repositorio en memoria: demuestra que el caso de uso no depende de Postgres. */
class DetencionesEnMemoria implements RepositorioDetenciones {
  readonly guardadas: Detencion[] = [];
  async obtener() {
    return null;
  }
  async obtenerActivaDeViaje(viajeId: number) {
    return this.guardadas.find((d) => d.viajeId === viajeId && d.activa) ?? null;
  }
  async crear(d: Detencion) {
    this.guardadas.push(d);
    return this.guardadas.length;
  }
  async guardarFin() {}
}

const viajes = (estado: Record<number, boolean>): ConsultaViajes => ({
  estaEnRuta: async (id) => (id in estado ? estado[id]! : null),
});
const reloj = { ahora: () => new Date('2026-11-28T10:00:00Z') };

describe('IniciarDetencion', () => {
  it('crea la detención de un viaje en ruta', async () => {
    const repo = new DetencionesEnMemoria();
    const caso = new IniciarDetencion(repo, viajes({ 1: true }), reloj);
    const resultado = await caso.ejecutar(1, 'Sin respuesta');
    expect(resultado).toMatchObject({ id: 1, viajeId: 1, inicioEn: '2026-11-28T10:00:00.000Z' });
  });

  it('falla si el viaje no existe, no está en ruta o ya está detenido', async () => {
    const repo = new DetencionesEnMemoria();
    const caso = new IniciarDetencion(repo, viajes({ 1: true, 2: false }), reloj);
    await expect(caso.ejecutar(99, null)).rejects.toBeInstanceOf(NoEncontrado);
    await expect(caso.ejecutar(2, null)).rejects.toBeInstanceOf(DatosInvalidos);
    await caso.ejecutar(1, null);
    await expect(caso.ejecutar(1, null)).rejects.toBeInstanceOf(Conflicto);
  });
});
