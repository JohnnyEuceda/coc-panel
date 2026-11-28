import { describe, expect, it } from 'vitest';
import { estadoCronometro, resolverUmbrales } from './umbrales';

const umbrales = [
  { minutos: 5, mensaje: 'Llamar al motorista' },
  { minutos: 10, mensaje: 'Llamar al coordinador' },
];
const inicio = 1_000_000;
const tras = (min: number, seg = 0) => inicio + (min * 60 + seg) * 1000;

describe('estadoCronometro', () => {
  it('normal antes del primer umbral', () => {
    const e = estadoCronometro(inicio, tras(4, 59), umbrales);
    expect(e.nivel).toBe('normal');
    expect(e.segundos).toBe(299);
    expect(e.siguiente?.minutos).toBe(5);
  });

  it('aviso entre umbrales y crítico al pasar el último', () => {
    expect(estadoCronometro(inicio, tras(5), umbrales).nivel).toBe('aviso');
    const critico = estadoCronometro(inicio, tras(10), umbrales);
    expect(critico.nivel).toBe('critico');
    expect(critico.siguiente).toBeNull();
    expect(critico.alcanzados).toHaveLength(2);
  });
});

describe('resolverUmbrales', () => {
  it('prefiere los umbrales propios del proceso', () => {
    const todos = [
      { id: 1, procesoId: null, minutos: 5, mensaje: 'g' },
      { id: 2, procesoId: 3, minutos: 2, mensaje: 'p' },
    ];
    expect(resolverUmbrales(todos, 3)).toEqual([{ minutos: 2, mensaje: 'p' }]);
    expect(resolverUmbrales(todos, 4)).toEqual([{ minutos: 5, mensaje: 'g' }]);
  });
});
