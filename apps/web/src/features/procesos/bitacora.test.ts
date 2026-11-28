import { describe, expect, it } from 'vitest';
import { enlaceBitacoraDelDia } from './bitacora';

describe('enlaceBitacoraDelDia', () => {
  it('reemplaza los marcadores con la fecha dada', () => {
    const plantilla = 'https://x/Informes/1.%20Granel/{yyyy}/{MM}%20{Mes}/Control%20Granel%20{dd}-{MM}-{yyyy}.xlsx';
    const url = enlaceBitacoraDelDia(plantilla, new Date(2026, 10, 5));
    expect(url).toBe('https://x/Informes/1.%20Granel/2026/11%20Noviembre/Control%20Granel%2005-11-2026.xlsx');
  });
});
