import type { DatosMotorista, Motorista, RegistroBloqueo } from '../../coc-panel.domain/motoristas/Motorista';

export interface RepositorioMotoristas {
  listar(): Promise<Motorista[]>;
  existe(id: number): Promise<boolean>;
  crear(datos: DatosMotorista): Promise<number>;
  actualizar(id: number, datos: DatosMotorista): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
  /** Empresa del motorista; null si no existe. */
  empresaDe(id: number): Promise<number | null>;
  cambiarActivo(id: number, activo: boolean): Promise<boolean>;
  tieneBloqueoAbierto(id: number): Promise<boolean>;
  bloquear(id: number, motivo: string, en: Date): Promise<void>;
  levantarBloqueo(id: number, nota: string | null, en: Date): Promise<void>;
  historialBloqueos(id: number): Promise<RegistroBloqueo[]>;
}

/** Lo que este slice necesita saber de una empresa (sin depender del slice empresas). */
export interface ConsultaEmpresas {
  /** Procesos que atiende la empresa; null si no existe. */
  procesosDe(empresaId: number): Promise<number[] | null>;
  /** true si la empresa existe y está activa. */
  estaActiva(empresaId: number): Promise<boolean>;
}
