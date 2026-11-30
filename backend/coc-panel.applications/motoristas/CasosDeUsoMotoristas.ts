import { Conflicto, DatosInvalidos, NoEncontrado } from '../../coc-panel.domain/comun/errores';
import type { Reloj } from '../comun/Reloj';
import { textoOpcional } from '../../coc-panel.domain/comun/validacion';
import { normalizarMotivoBloqueo, normalizarMotorista, validarProcesosDeEmpresa, type DatosMotorista, type Motorista, type RegistroBloqueo } from '../../coc-panel.domain/motoristas/Motorista';
import { validarActivoConEmpresa } from '../../coc-panel.domain/comun/dependenciaEmpresa';
import type { ConsultaEmpresas, RepositorioMotoristas } from './contratos';

const noExiste = (id: number) => new NoEncontrado(`No existe el motorista ${id}.`);

export class ListarMotoristas {
  constructor(private readonly repositorio: RepositorioMotoristas) {}

  ejecutar(): Promise<Motorista[]> {
    return this.repositorio.listar();
  }
}

/** Crear y actualizar comparten las reglas: datos válidos + procesos de su empresa. */
abstract class GuardarMotoristaBase {
  constructor(
    protected readonly repositorio: RepositorioMotoristas,
    private readonly empresas: ConsultaEmpresas,
  ) {}

  protected async validar(datos: DatosMotorista): Promise<DatosMotorista> {
    const limpios = normalizarMotorista(datos);
    validarProcesosDeEmpresa(limpios.procesoIds, await this.empresas.procesosDe(limpios.empresaId));
    validarActivoConEmpresa(limpios.activo, await this.empresas.estaActiva(limpios.empresaId), 'El motorista');
    return limpios;
  }
}

/** Activar / desactivar un motorista (p. ej. tras reactivar su empresa). */
export class CambiarEstadoMotorista {
  constructor(
    private readonly repositorio: RepositorioMotoristas,
    private readonly empresas: ConsultaEmpresas,
  ) {}

  async ejecutar(id: number, activo: boolean): Promise<void> {
    const empresaId = await this.repositorio.empresaDe(id);
    if (empresaId === null) throw noExiste(id);
    validarActivoConEmpresa(activo, await this.empresas.estaActiva(empresaId), 'El motorista');
    if (!(await this.repositorio.cambiarActivo(id, activo))) throw noExiste(id);
  }
}

export class CrearMotorista extends GuardarMotoristaBase {
  async ejecutar(datos: DatosMotorista): Promise<{ id: number }> {
    return { id: await this.repositorio.crear(await this.validar(datos)) };
  }
}

export class ActualizarMotorista extends GuardarMotoristaBase {
  async ejecutar(id: number, datos: DatosMotorista): Promise<void> {
    if (!(await this.repositorio.actualizar(id, await this.validar(datos)))) throw noExiste(id);
  }
}

export class EliminarMotorista {
  constructor(private readonly repositorio: RepositorioMotoristas) {}

  async ejecutar(id: number): Promise<void> {
    if (!(await this.repositorio.eliminar(id))) throw noExiste(id);
  }
}

/** Pone al motorista en lista negra: ya no se le puede asignar a viajes. */
export class BloquearMotorista {
  constructor(
    private readonly repositorio: RepositorioMotoristas,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: number, motivo: string): Promise<void> {
    const limpio = normalizarMotivoBloqueo(motivo);
    if (!(await this.repositorio.existe(id))) throw noExiste(id);
    if (await this.repositorio.tieneBloqueoAbierto(id)) throw new Conflicto('El motorista ya está en lista negra.');
    await this.repositorio.bloquear(id, limpio, this.reloj.ahora());
  }
}

/** Saca al motorista de la lista negra; el bloqueo queda en el historial. */
export class LevantarBloqueoMotorista {
  constructor(
    private readonly repositorio: RepositorioMotoristas,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: number, nota: string | null): Promise<void> {
    if (!(await this.repositorio.existe(id))) throw noExiste(id);
    if (!(await this.repositorio.tieneBloqueoAbierto(id))) {
      throw new DatosInvalidos('El motorista no está en lista negra.');
    }
    await this.repositorio.levantarBloqueo(id, textoOpcional(nota, 'La nota', 500), this.reloj.ahora());
  }
}

export class HistorialBloqueos {
  constructor(private readonly repositorio: RepositorioMotoristas) {}

  async ejecutar(id: number): Promise<RegistroBloqueo[]> {
    if (!(await this.repositorio.existe(id))) throw noExiste(id);
    return this.repositorio.historialBloqueos(id);
  }
}
