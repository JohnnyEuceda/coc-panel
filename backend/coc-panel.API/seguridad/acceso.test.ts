import { describe, expect, it } from 'vitest';
import { generarContrasenaTemporal, validarContrasenaNueva } from '../../coc-panel.domain/acceso/Contrasena';
import { puedeAsignarRol, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import { hashToken } from '../../coc-panel.domain/acceso/Tokens';
import { decidirAcceso, POLITICAS } from './politicas';
import { HasherScrypt } from '../../coc-panel.infrastructure/seguridad/HasherScrypt';

const base: UsuarioSesion = {
  id: 5,
  numero: 3,
  nombreCompleto: 'Ana Prueba',
  correo: 'ana@ejemplo.com',
  esGlobal: false,
  rol: { id: 1, nombre: 'Operador' },
  permisos: ['monitoreo.ver', 'viajes.crear', 'historial.ver', 'catalogos.ver', 'catalogos.editar'],
  centroId: 1,
  centroActivo: { id: 1, nombre: 'COC' },
  debeCambiarContrasena: false,
};
const global: UsuarioSesion = { ...base, esGlobal: true, rol: null, permisos: [] };

describe('decidirAcceso (tabla de políticas)', () => {
  it('sin sesión solo deja pasar rutas públicas', () => {
    expect(decidirAcceso('GET /salud', null)).toBe('permitido');
    expect(decidirAcceso('POST /auth/login', null)).toBe('permitido');
    expect(decidirAcceso('GET /viajes', null)).toBe('no-autenticado');
  });

  it('niega por defecto las rutas que no están en la tabla (solo global)', () => {
    expect(decidirAcceso('GET /ruta-nueva-olvidada', base)).toBe('prohibido');
    expect(decidirAcceso('GET /ruta-nueva-olvidada', global)).toBe('permitido');
  });

  it('el operador no borra catálogos ni viajes, pero sí edita', () => {
    expect(decidirAcceso('PUT /motoristas/:id', base)).toBe('permitido');
    expect(decidirAcceso('DELETE /motoristas/:id', base)).toBe('prohibido');
    expect(decidirAcceso('DELETE /viajes/:id', base)).toBe('prohibido');
  });

  it('roles y centros son exclusivos del global', () => {
    const gerente = { ...base, permisos: [...base.permisos, 'usuarios.gestionar' as const] };
    expect(decidirAcceso('GET /roles', gerente)).toBe('permitido');
    expect(decidirAcceso('POST /roles', gerente)).toBe('prohibido');
    expect(decidirAcceso('POST /centros', gerente)).toBe('prohibido');
    expect(decidirAcceso('POST /centros', global)).toBe('permitido');
  });

  it('con contraseña pendiente solo puede cambiarla', () => {
    const pendiente = { ...global, debeCambiarContrasena: true };
    expect(decidirAcceso('GET /viajes', pendiente)).toBe('debe-cambiar-contrasena');
    expect(decidirAcceso('POST /auth/cambiar-contrasena', pendiente)).toBe('permitido');
  });

  it('todas las claves de la tabla tienen formato "MÉTODO /ruta"', () => {
    for (const clave of Object.keys(POLITICAS)) expect(clave).toMatch(/^(GET|POST|PUT|DELETE) \/[\w\-/:]*$/);
  });
});

describe('anti-escalamiento', () => {
  it('solo asigna roles con permisos que el actor ya tiene', () => {
    expect(puedeAsignarRol(base, ['monitoreo.ver'])).toBe(true);
    expect(puedeAsignarRol(base, ['monitoreo.ver', 'viajes.borrar'])).toBe(false);
    expect(puedeAsignarRol(global, ['viajes.borrar', 'usuarios.gestionar'])).toBe(true);
  });
});

describe('contraseñas', () => {
  it('exige largo, letra y número, y no contener el usuario del correo', () => {
    expect(() => validarContrasenaNueva('corta1')).toThrow();
    expect(() => validarContrasenaNueva('solamenteletras')).toThrow();
    expect(() => validarContrasenaNueva('ana12345678', 'ana@ejemplo.com')).toThrow();
    expect(() => validarContrasenaNueva('Montaña-segura-2027')).not.toThrow();
  });

  it('genera temporales válidas y distintas', () => {
    const a = generarContrasenaTemporal();
    expect(() => validarContrasenaNueva(a)).not.toThrow();
    expect(a).not.toBe(generarContrasenaTemporal());
  });

  it('scrypt verifica la correcta y rechaza la incorrecta', async () => {
    const hasher = new HasherScrypt(2 ** 12); // N bajo solo para que la prueba sea rápida
    const hash = await hasher.hashear('Clave-de-prueba-1');
    expect(hash.startsWith('scrypt$4096$8$1$')).toBe(true);
    expect(await hasher.verificar('Clave-de-prueba-1', hash)).toBe(true);
    expect(await hasher.verificar('Clave-de-prueba-2', hash)).toBe(false);
    expect(await hasher.verificar('x', 'formato-invalido')).toBe(false);
  });

  it('el token se guarda como SHA-256 (64 hex)', () => {
    expect(hashToken('abc')).toMatch(/^[0-9a-f]{64}$/);
  });
});
