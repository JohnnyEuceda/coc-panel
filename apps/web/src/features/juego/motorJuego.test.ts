import { describe, expect, it } from 'vitest';
import { avanzar, estadoInicial, puntaje, saltar } from './motorJuego';

describe('motor del camioncito', () => {
  it('no avanza hasta que se arranca, y suma puntos al avanzar', () => {
    const e = estadoInicial();
    avanzar(e);
    expect(puntaje(e)).toBe(0);
    saltar(e);
    for (let i = 0; i < 60; i++) avanzar(e, () => 0.99);
    expect(puntaje(e)).toBeGreaterThan(0);
  });

  it('choca con un obstáculo si no salta', () => {
    const e = estadoInicial();
    e.iniciado = true;
    e.obstaculos.push({ x: 40, tipo: 'cono', ancho: 7, alto: 11 });
    avanzar(e, () => 0.99);
    expect(e.terminado).toBe(true);
  });

  it('saltando a tiempo lo esquiva', () => {
    const e = estadoInicial();
    saltar(e);
    for (let i = 0; i < 8; i++) avanzar(e, () => 0.99); // ya va en el aire
    e.obstaculos.push({ x: 30, tipo: 'cono', ancho: 7, alto: 11 });
    avanzar(e, () => 0.99);
    expect(e.terminado).toBe(false);
  });
});
