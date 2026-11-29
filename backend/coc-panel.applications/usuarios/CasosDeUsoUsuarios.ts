import { DatosInvalidos, NoEncontrado, Prohibido } from '../../coc-panel.domain/comun/errores';
import { generarContrasenaTemporal } from '../../coc-panel.domain/acceso/Contrasena';
import { type HasherContrasenas } from '../acceso/contratos';
import { puedeAsignarRol, type UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import type { DatosUsuario, Usuario, UsuarioObjetivo } from '../../coc-panel.domain/usuarios/Usuario';
import type { RepositorioUsuarios } from './contratos';

function limpiar(d: DatosUsuario): DatosUsuario {
  const opcional = (v: string | null) => (v && v.trim() ? v.trim() : null);
  const datos = {
    ...d,
    nombre1: d.nombre1.trim(),
    apellido1: d.apellido1.trim(),
    nombre2: opcional(d.nombre2),
    apellido2: opcional(d.apellido2),
    telefono: opcional(d.telefono),
    correo: d.correo.trim().toLowerCase(),
  };
  if (!datos.nombre1 || !datos.apellido1) throw new DatosInvalidos('El primer nombre y el primer apellido son obligatorios.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.correo)) throw new DatosInvalidos('El correo no es válido.');
  return datos;
}

/**
 * Reglas para gestionar usuarios:
 *  - Solo dentro del centro en el que trabaja el actor.
 *  - Nadie toca al usuario global (salvo él mismo, desde "cambiar contraseña").
 *  - Anti-escalamiento: solo se asignan roles cuyos permisos el actor ya tiene,
 *    y no se edita a alguien con más permisos que uno.
 */
export class GestionarUsuarios {
  constructor(
    private readonly repo: RepositorioUsuarios,
    private readonly hasher: HasherContrasenas,
  ) {}

  listar(actor: UsuarioSesion): Promise<Usuario[]> {
    return this.repo.listar(actor.centroActivo.id);
  }

  operadores(actor: UsuarioSesion) {
    return this.repo.operadores(actor.centroActivo.id);
  }

  async crear(actor: UsuarioSesion, entrada: DatosUsuario): Promise<{ usuario: Usuario; contrasenaTemporal: string }> {
    const datos = limpiar(entrada);
    await this.validarRolAsignable(actor, datos.rolId);
    const contrasenaTemporal = generarContrasenaTemporal();
    const usuario = await this.repo.crear(actor.centroActivo.id, datos, await this.hasher.hashear(contrasenaTemporal));
    return { usuario, contrasenaTemporal };
  }

  async actualizar(actor: UsuarioSesion, id: number, entrada: DatosUsuario): Promise<void> {
    const datos = limpiar(entrada);
    const objetivo = await this.objetivoPermitido(actor, id);
    if (objetivo.id === actor.id) {
      if (!datos.activo) throw new DatosInvalidos('No puedes desactivar tu propio usuario.');
      if (actor.rol && datos.rolId !== actor.rol.id) throw new DatosInvalidos('No puedes cambiar tu propio rol.');
    } else {
      await this.validarRolAsignable(actor, datos.rolId);
    }
    await this.repo.actualizar(id, datos);
    if (!datos.activo) await this.repo.cerrarSesiones(id);
  }

  async restablecerContrasena(actor: UsuarioSesion, id: number): Promise<{ contrasenaTemporal: string }> {
    const objetivo = await this.objetivoPermitido(actor, id);
    if (objetivo.id === actor.id) throw new DatosInvalidos('Para tu propia contraseña usa "Cambiar contraseña".');
    const contrasenaTemporal = generarContrasenaTemporal();
    await this.repo.fijarContrasenaTemporal(id, await this.hasher.hashear(contrasenaTemporal));
    await this.repo.cerrarSesiones(id);
    return { contrasenaTemporal };
  }

  private async validarRolAsignable(actor: UsuarioSesion, rolId: number): Promise<void> {
    const permisos = await this.repo.permisosDeRol(rolId);
    if (!permisos) throw new NoEncontrado(`No existe el rol ${rolId}.`);
    if (!puedeAsignarRol(actor, permisos)) {
      throw new Prohibido('No puedes asignar un rol con permisos que tú no tienes.');
    }
  }

  private async objetivoPermitido(actor: UsuarioSesion, id: number): Promise<UsuarioObjetivo> {
    const objetivo = await this.repo.objetivo(id);
    if (!objetivo || objetivo.centroId !== actor.centroActivo.id || objetivo.esGlobal) {
      throw new NoEncontrado(`No existe el usuario ${id}.`);
    }
    if (objetivo.id !== actor.id && !puedeAsignarRol(actor, objetivo.permisosRol)) {
      throw new Prohibido('No puedes modificar a un usuario con más permisos que tú.');
    }
    return objetivo;
  }
}
