import { DatosInvalidos, DemasiadosIntentos, NoAutenticado, NoEncontrado } from '../../coc-panel.domain/comun/errores';
import type { Reloj } from '../comun/Reloj';
import { validarContrasenaNueva } from '../../coc-panel.domain/acceso/Contrasena';
import { type HasherContrasenas } from './contratos';
import type { UsuarioSesion } from '../../coc-panel.domain/acceso/Permisos';
import type { RepositorioAcceso } from './contratos';
import { generarTokenSesion, hashToken, INACTIVIDAD_MS, MAX_FALLOS_CORREO_IP, MAX_FALLOS_POR_CORREO, MAX_FALLOS_POR_IP, VENTANA_INTENTOS_MS, VIGENCIA_MAXIMA_MS } from '../../coc-panel.domain/acceso/Tokens';

const MENSAJE_GENERICO = 'Correo o contraseña incorrectos.';

export class IniciarSesion {
  /** Hash de una contraseña aleatoria: se verifica aunque el correo no exista (mismo tiempo de respuesta). */
  private hashFicticio: Promise<string>;

  constructor(
    private readonly repo: RepositorioAcceso,
    private readonly hasher: HasherContrasenas,
    private readonly reloj: Reloj,
  ) {
    this.hashFicticio = hasher.hashear(generarTokenSesion());
  }

  async ejecutar(correoEntrada: string, contrasena: string, ip: string, agente: string): Promise<{ token: string }> {
    const correo = correoEntrada.trim().toLowerCase();
    const ahora = this.reloj.ahora();

    const fallos = await this.repo.fallosRecientes(correo, ip, new Date(ahora.getTime() - VENTANA_INTENTOS_MS));
    if (
      fallos.porCorreoIp >= MAX_FALLOS_CORREO_IP ||
      fallos.porCorreo >= MAX_FALLOS_POR_CORREO ||
      fallos.porIp >= MAX_FALLOS_POR_IP
    ) {
      throw new DemasiadosIntentos('Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.');
    }

    const credencial = await this.repo.credencialPorCorreo(correo);
    const coincide = await this.hasher.verificar(contrasena, credencial?.hash ?? (await this.hashFicticio));
    const valido = !!credencial && coincide && credencial.activo && credencial.centroActivo;
    await this.repo.registrarIntento(correo, ip, valido);
    if (!valido || !credencial) throw new NoAutenticado(MENSAJE_GENERICO);

    const token = generarTokenSesion();
    await this.repo.crearSesion({
      idHash: hashToken(token),
      usuarioId: credencial.id,
      centroActivoId: await this.repo.centroDeUsuario(credencial.id),
      expiraEn: new Date(ahora.getTime() + INACTIVIDAD_MS),
      ip,
      agente,
    });
    await this.repo.marcarAcceso(credencial.id);
    return { token };
  }
}

/** Devuelve el usuario de un token vigente (o null) y renueva su vencimiento. */
export class ValidarSesion {
  constructor(
    private readonly repo: RepositorioAcceso,
    private readonly reloj: Reloj,
  ) {}

  ejecutar(token: string): Promise<UsuarioSesion | null> {
    const ahora = this.reloj.ahora();
    return this.repo.usuarioDeSesion(hashToken(token), ahora, new Date(ahora.getTime() + INACTIVIDAD_MS), VIGENCIA_MAXIMA_MS);
  }
}

export class CerrarSesion {
  constructor(private readonly repo: RepositorioAcceso) {}

  ejecutar(token: string): Promise<void> {
    return this.repo.eliminarSesion(hashToken(token));
  }
}

/** Cambia la contraseña propia y cierra las demás sesiones del usuario. */
export class CambiarContrasena {
  constructor(
    private readonly repo: RepositorioAcceso,
    private readonly hasher: HasherContrasenas,
  ) {}

  async ejecutar(usuario: UsuarioSesion, tokenActual: string, actual: string, nueva: string): Promise<void> {
    const hash = await this.repo.hashDeUsuario(usuario.id);
    if (!hash || !(await this.hasher.verificar(actual, hash))) {
      throw new DatosInvalidos('La contraseña actual no es correcta.');
    }
    if (actual === nueva) throw new DatosInvalidos('La contraseña nueva debe ser distinta de la actual.');
    validarContrasenaNueva(nueva, usuario.correo);
    await this.repo.cambiarContrasena(usuario.id, await this.hasher.hashear(nueva));
    await this.repo.eliminarSesionesDe(usuario.id, hashToken(tokenActual));
  }
}

/** Solo el usuario global: cambia el centro en el que está trabajando. */
export class CambiarCentroActivo {
  constructor(private readonly repo: RepositorioAcceso) {}

  async ejecutar(tokenActual: string, centroId: number): Promise<void> {
    if (!(await this.repo.cambiarCentroActivo(hashToken(tokenActual), centroId))) {
      throw new NoEncontrado(`No existe el centro ${centroId}.`);
    }
  }
}

/** Al arrancar: crea el usuario global (único) si todavía no existe. */
export class AsegurarUsuarioGlobal {
  constructor(
    private readonly repo: RepositorioAcceso,
    private readonly hasher: HasherContrasenas,
  ) {}

  async ejecutar(correo: string | undefined, contrasena: string | undefined): Promise<'existe' | 'creado'> {
    if (await this.repo.existeUsuarioGlobal()) return 'existe';
    if (!correo || !contrasena) {
      throw new Error('No existe el usuario global: define ADMIN_CORREO y ADMIN_CONTRASENA en el .env (iniciar.bat lo hace).');
    }
    validarContrasenaNueva(contrasena);
    await this.repo.crearUsuarioGlobal({
      correo: correo.trim().toLowerCase(),
      hash: await this.hasher.hashear(contrasena),
      nombre1: 'Administrador',
      apellido1: 'Global',
    });
    return 'creado';
  }
}
