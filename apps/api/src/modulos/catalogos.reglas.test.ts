import { describe, expect, it } from 'vitest';
import { normalizarEmpresa, validarProcesosEnUso } from './empresas/dominio/Empresa';
import { normalizarMotorista, validarProcesosDeEmpresa } from './motoristas/dominio/Motorista';
import { normalizarPlantel } from './planteles/dominio/Plantel';
import { normalizarProceso } from './procesos/dominio/Proceso';
import { normalizarUnidad, validarProcesoDeEmpresa } from './unidades/dominio/Unidad';

/** Reglas de los catálogos (dominio puro, sin base de datos). */
describe('procesos', () => {
  it('normaliza el color y exige formato hexadecimal', () => {
    expect(normalizarProceso({ nombre: ' Granel ', color: '#16A34A', activo: true })).toEqual({
      nombre: 'Granel',
      color: '#16a34a',
      activo: true,
    });
    expect(() => normalizarProceso({ nombre: 'X', color: 'verde', activo: true })).toThrow('hexadecimal');
  });
});

describe('empresas', () => {
  it('exige al menos un proceso y no deja quitar procesos en uso', () => {
    expect(() => normalizarEmpresa({ nombre: 'A', comentarios: null, activo: true, procesoIds: [] })).toThrow(
      'al menos a un proceso',
    );
    expect(() => validarProcesosEnUso([1], [{ procesoId: 2, nombre: 'Granel' }])).toThrow('"Granel"');
    expect(() => validarProcesosEnUso([1, 2], [{ procesoId: 2, nombre: 'Granel' }])).not.toThrow();
  });
});

describe('motoristas', () => {
  const datos = {
    nombre1: 'mario',
    nombre2: '',
    apellido1: 'Demo',
    apellido2: null,
    dni: '0801-1990-12345',
    telefono: '9999-0000',
    empresaId: 1,
    procesoIds: [2, 1, 2],
    activo: true,
    comentarios: '  Prefiere llamadas en la mañana  ',
  };

  it('normaliza datos y procesos', () => {
    const m = normalizarMotorista(datos);
    expect(m.nombre2).toBeNull();
    expect(m.procesoIds).toEqual([1, 2]);
  });

  it('exige DNI, teléfono y al menos un proceso', () => {
    expect(() => normalizarMotorista({ ...datos, dni: '1' })).toThrow('DNI');
    expect(() => normalizarMotorista({ ...datos, telefono: 'abc' })).toThrow('teléfono');
    expect(() => normalizarMotorista({ ...datos, procesoIds: [] })).toThrow('al menos un proceso');
  });

  it('solo procesos que atiende su empresa', () => {
    expect(() => validarProcesosDeEmpresa([1, 3], [1, 2])).toThrow('empresa no atiende');
    expect(() => validarProcesosDeEmpresa([1], null)).toThrow('no existe');
  });
});

describe('unidades', () => {
  it('placa en mayúsculas y proceso de su empresa', () => {
    const u = normalizarUnidad({
      placa: ' tcb-1028 ',
      registro: ' 1028 ',
      tipoUnidadId: 1,
      empresaId: 1,
      procesoId: 1,
      activo: true,
      gps: { plataforma: ' Wialon ', usuario: '', contrasena: ' con espacio ' },
    });
    expect(u.placa).toBe('TCB-1028');
    expect(u.registro).toBe('1028');
    expect(u.gps).toEqual({ plataforma: 'Wialon', usuario: null, contrasena: ' con espacio ' });
    expect(() => validarProcesoDeEmpresa(3, [1, 2])).toThrow('no da transporte');
  });
});

describe('planteles', () => {
  const base = {
    nombre: 'Granja 1',
    tipoPlantelId: 1,
    latitud: null,
    longitud: null,
    enlaceMapa: null,
    comentarios: null,
    activo: true,
    roles: [{ procesoId: 1, rol: 'ORIGEN' as const }],
  };

  it('quita roles duplicados y exige al menos una casilla', () => {
    const p = normalizarPlantel({
      ...base,
      roles: [
        { procesoId: 1, rol: 'ORIGEN' },
        { procesoId: 1, rol: 'ORIGEN' },
        { procesoId: 2, rol: 'DESTINO' },
      ],
    });
    expect(p.roles).toHaveLength(2);
    expect(() => normalizarPlantel({ ...base, roles: [] })).toThrow('al menos una casilla');
  });

  it('coordenadas juntas y en rango; enlace http(s)', () => {
    expect(() => normalizarPlantel({ ...base, latitud: 15.8 })).toThrow('juntas');
    expect(() => normalizarPlantel({ ...base, latitud: 95, longitud: -87 })).toThrow('latitud');
    expect(() => normalizarPlantel({ ...base, enlaceMapa: 'maps.google.com' })).toThrow('http');
    const ok = normalizarPlantel({
      ...base,
      latitud: 15.82,
      longitud: -87.92,
      enlaceMapa: ' https://maps.google.com/?q=15.82,-87.92 ',
      comentarios: '  ',
    });
    expect(ok.enlaceMapa).toBe('https://maps.google.com/?q=15.82,-87.92');
    expect(ok.comentarios).toBeNull();
  });
});
