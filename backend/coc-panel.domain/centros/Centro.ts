import { textoRequerido } from '../comun/validacion';

/** Centro de monitoreo: un "cliente" del SaaS, con sus propios datos y usuarios. */
export interface Centro {
  readonly id: number;
  readonly nombre: string;
  readonly pais: string;
  readonly activo: boolean;
  /** Usuarios del centro (sin contar al global). */
  readonly usuarios: number;
}

export interface DatosCentro {
  readonly nombre: string;
  readonly pais: string;
  readonly activo: boolean;
}

/** Umbrales de detención con los que nace un centro nuevo (protocolo vigente). */
export const UMBRALES_INICIALES = [
  { minutos: 5, mensaje: 'Llamar al motorista' },
  { minutos: 10, mensaje: 'Llamar al coordinador de seguridad de la zona' },
] as const;

export function normalizarCentro(d: DatosCentro): DatosCentro {
  return {
    nombre: textoRequerido(d.nombre, 'El nombre del centro', 120),
    pais: textoRequerido(d.pais, 'El país', 60),
    activo: d.activo,
  };
}
