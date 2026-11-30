import { describe, expect, it } from 'vitest';
import { debeDesactivarDependientes, validarActivoConEmpresa } from './dependenciaEmpresa';

describe('dependencia de la empresa', () => {
  it('solo desactiva dependientes cuando la empresa pasa de activa a inactiva', () => {
    expect(debeDesactivarDependientes(true, false)).toBe(true);
    expect(debeDesactivarDependientes(false, false)).toBe(false);
    expect(debeDesactivarDependientes(true, true)).toBe(false);
    // Reactivar la empresa NO reactiva a nadie
    expect(debeDesactivarDependientes(false, true)).toBe(false);
  });

  it('no deja activar un motorista o unidad con la empresa inactiva', () => {
    expect(() => validarActivoConEmpresa(true, false, 'El motorista')).toThrow('Activa primero la empresa');
    expect(() => validarActivoConEmpresa(false, false, 'La unidad')).not.toThrow();
    expect(() => validarActivoConEmpresa(true, true, 'La unidad')).not.toThrow();
  });
});
