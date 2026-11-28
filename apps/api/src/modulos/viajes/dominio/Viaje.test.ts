import { describe, expect, it } from 'vitest';
import { DatosInvalidos } from '../../../shared/dominio/errores';
import { validarNuevoViaje, validarPuedeFinalizar, type NuevoViaje } from './Viaje';

const ahora = new Date('2026-11-28T10:00:00Z');
const base: NuevoViaje = {
  procesoId: 1,
  motoristaId: 1,
  unidadId: 1,
  origenId: 1,
  destinoId: 2,
  salidaEn: ahora,
  observaciones: null,
};

describe('validarNuevoViaje', () => {
  it('acepta un viaje válido', () => {
    expect(() => validarNuevoViaje(base, ahora)).not.toThrow();
  });

  it('rechaza origen igual a destino', () => {
    expect(() => validarNuevoViaje({ ...base, destinoId: 1 }, ahora)).toThrow(DatosInvalidos);
  });

  it('rechaza una salida en el futuro', () => {
    const futuro = new Date(ahora.getTime() + 60 * 60_000);
    expect(() => validarNuevoViaje({ ...base, salidaEn: futuro }, ahora)).toThrow(DatosInvalidos);
  });
});

describe('validarPuedeFinalizar', () => {
  it('solo permite finalizar viajes en ruta', () => {
    expect(() => validarPuedeFinalizar('EN_RUTA')).not.toThrow();
    expect(() => validarPuedeFinalizar('FINALIZADO')).toThrow(DatosInvalidos);
  });
});
