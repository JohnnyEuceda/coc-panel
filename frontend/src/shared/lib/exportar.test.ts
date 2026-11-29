import { describe, expect, it } from 'vitest';
import { valorCelda } from './exportar';

describe('valorCelda', () => {
  it('convierte vacíos en null y respeta números y textos', () => {
    expect(valorCelda('')).toBeNull();
    expect(valorCelda(undefined)).toBeNull();
    expect(valorCelda(0)).toBe(0);
    expect(valorCelda('TCB-1028')).toBe('TCB-1028');
  });
});
