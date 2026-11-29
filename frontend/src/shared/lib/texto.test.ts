import { describe, expect, it } from 'vitest';
import { coincide, normalizarBusqueda } from './texto';

describe('búsqueda', () => {
  it('ignora guiones, espacios, tildes y mayúsculas', () => {
    expect(normalizarBusqueda(' tcb-1028 ')).toBe('TCB1028');
    expect(normalizarBusqueda('Logística')).toBe('LOGISTICA');
  });

  it('encuentra una unidad por parte de la placa o del registro', () => {
    expect(coincide('1028', 'TCB-1028', null)).toBe(true);
    expect(coincide('55', 'HAA-1234', 'REG-55')).toBe(true);
    expect(coincide('999', 'HAA-1234', '55')).toBe(false);
    expect(coincide('', 'X')).toBe(true);
  });
});
