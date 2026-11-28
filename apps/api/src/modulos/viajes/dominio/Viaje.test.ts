import { describe, expect, it } from 'vitest';
import { DatosInvalidos } from '../../../shared/dominio/errores';
import {
  validarCoherencia,
  validarEdicionViaje,
  validarNuevoViaje,
  validarPuedeFinalizar,
  type HechosViaje,
  type NuevoViaje,
} from './Viaje';

const ahora = new Date('2026-11-28T10:00:00Z');
const base: NuevoViaje = {
  procesoId: 1,
  motoristaId: 10,
  unidadId: 20,
  origenId: 1,
  destinoId: 2,
  salidaEn: ahora,
  observaciones: null,
};

const hechosOk: HechosViaje = {
  motorista: { nombre: 'Mario Demo', empresaId: 5, procesoIds: [1, 2], activo: true, enListaNegra: false },
  unidad: { placa: 'TCB-1028', empresaId: 5, procesoId: 1, activo: true },
  origenHabilitado: true,
  destinoHabilitado: true,
};

describe('validarNuevoViaje', () => {
  it('acepta un viaje válido', () => {
    expect(() => validarNuevoViaje(base, ahora)).not.toThrow();
  });

  it('rechaza origen igual a destino y salida en el futuro', () => {
    expect(() => validarNuevoViaje({ ...base, destinoId: 1 }, ahora)).toThrow(DatosInvalidos);
    const futuro = new Date(ahora.getTime() + 60 * 60_000);
    expect(() => validarNuevoViaje({ ...base, salidaEn: futuro }, ahora)).toThrow(DatosInvalidos);
  });
});

describe('validarEdicionViaje', () => {
  const edicion = { ...base, llegadaEn: null, observacionFinal: 'x' };

  it('en ruta: quita llegada y comentario final', () => {
    expect(validarEdicionViaje(edicion, 'EN_RUTA', ahora)).toMatchObject({ llegadaEn: null, observacionFinal: null });
  });

  it('finalizado: exige llegada posterior a la salida', () => {
    expect(() => validarEdicionViaje(edicion, 'FINALIZADO', ahora)).toThrow('llegada');
    const antes = new Date(ahora.getTime() - 60_000);
    expect(() =>
      validarEdicionViaje({ ...edicion, llegadaEn: antes }, 'FINALIZADO', ahora),
    ).toThrow('anterior');
  });
});

describe('validarCoherencia', () => {
  it('acepta un viaje que cumple todas las reglas', () => {
    expect(() => validarCoherencia(base, hechosOk)).not.toThrow();
  });

  it('rechaza motorista no autorizado, unidad de otro proceso o de otra empresa', () => {
    const m = hechosOk.motorista!;
    const u = hechosOk.unidad!;
    expect(() => validarCoherencia(base, { ...hechosOk, motorista: { ...m, procesoIds: [2] } })).toThrow('autorizado');
    expect(() => validarCoherencia(base, { ...hechosOk, unidad: { ...u, procesoId: 9 } })).toThrow('otro proceso');
    expect(() => validarCoherencia(base, { ...hechosOk, unidad: { ...u, empresaId: 6 } })).toThrow('otra empresa');
  });

  it('rechaza orígenes y destinos no habilitados', () => {
    expect(() => validarCoherencia(base, { ...hechosOk, origenHabilitado: false })).toThrow('origen');
    expect(() => validarCoherencia(base, { ...hechosOk, destinoHabilitado: false })).toThrow('destino');
  });

  it('lista negra: bloquea al asignar, pero permite editar si el motorista no cambió', () => {
    const negra = { ...hechosOk, motorista: { ...hechosOk.motorista!, enListaNegra: true } };
    expect(() => validarCoherencia(base, negra)).toThrow('lista negra');
    expect(() => validarCoherencia(base, negra, { motoristaId: 10, unidadId: 20 })).not.toThrow();
  });
});

describe('validarPuedeFinalizar', () => {
  it('solo permite finalizar viajes en ruta', () => {
    expect(() => validarPuedeFinalizar('EN_RUTA')).not.toThrow();
    expect(() => validarPuedeFinalizar('FINALIZADO')).toThrow(DatosInvalidos);
  });
});
