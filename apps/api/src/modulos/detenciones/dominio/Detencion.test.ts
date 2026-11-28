import { describe, expect, it } from 'vitest';
import { Conflicto, DatosInvalidos } from '../../../shared/dominio/errores';
import { Detencion } from './Detencion';
import { resolverUmbrales, validarUmbrales, type UmbralConfigurado } from './Umbral';

const inicio = new Date('2026-11-28T10:00:00Z');
const masMinutos = (m: number, s = 0) => new Date(inicio.getTime() + m * 60_000 + s * 1000);

describe('Detencion', () => {
  it('cuenta minutos completos transcurridos', () => {
    const d = Detencion.iniciar(1, inicio, null);
    expect(d.minutosTranscurridos(masMinutos(4, 59))).toBe(4);
    expect(d.minutosTranscurridos(masMinutos(5))).toBe(5);
  });

  it('devuelve los umbrales alcanzados en orden', () => {
    const d = Detencion.iniciar(1, inicio, null);
    const umbrales = [
      { minutos: 10, mensaje: 'coordinador' },
      { minutos: 5, mensaje: 'motorista' },
    ];
    expect(d.umbralesAlcanzados(umbrales, masMinutos(4))).toEqual([]);
    expect(d.umbralesAlcanzados(umbrales, masMinutos(6)).map((u) => u.mensaje)).toEqual(['motorista']);
    expect(d.umbralesAlcanzados(umbrales, masMinutos(12)).map((u) => u.mensaje)).toEqual([
      'motorista',
      'coordinador',
    ]);
  });

  it('al finalizar deja de contar tiempo', () => {
    const d = Detencion.iniciar(1, inicio, '  ').finalizar(masMinutos(7), 'Llanta ponchada');
    expect(d.activa).toBe(false);
    expect(d.motivo).toBe('Llanta ponchada');
    expect(d.minutosTranscurridos(masMinutos(60))).toBe(7);
  });

  it('no permite finalizar dos veces ni antes del inicio', () => {
    const d = Detencion.iniciar(1, inicio, null);
    expect(() => d.finalizar(masMinutos(-1), null)).toThrow(DatosInvalidos);
    const fin = d.finalizar(masMinutos(1), null);
    expect(() => fin.finalizar(masMinutos(2), null)).toThrow(Conflicto);
  });
});

describe('resolverUmbrales', () => {
  const todos: UmbralConfigurado[] = [
    { id: 1, procesoId: null, minutos: 10, mensaje: 'global 10' },
    { id: 2, procesoId: null, minutos: 5, mensaje: 'global 5' },
    { id: 3, procesoId: 7, minutos: 3, mensaje: 'propio 3' },
  ];

  it('usa los propios del proceso si existen', () => {
    expect(resolverUmbrales(todos, 7).map((u) => u.mensaje)).toEqual(['propio 3']);
  });

  it('usa los globales ordenados si el proceso no tiene propios', () => {
    expect(resolverUmbrales(todos, 99).map((u) => u.minutos)).toEqual([5, 10]);
  });
});

describe('validarUmbrales', () => {
  it('rechaza minutos repetidos, inválidos o sin mensaje', () => {
    expect(() => validarUmbrales([{ minutos: 5, mensaje: 'a' }, { minutos: 5, mensaje: 'b' }], true)).toThrow();
    expect(() => validarUmbrales([{ minutos: 0, mensaje: 'a' }], true)).toThrow();
    expect(() => validarUmbrales([{ minutos: 5, mensaje: '  ' }], true)).toThrow();
  });

  it('la regla global no puede quedar vacía, la de un proceso sí', () => {
    expect(() => validarUmbrales([], true)).toThrow(DatosInvalidos);
    expect(validarUmbrales([], false)).toEqual([]);
  });
});
