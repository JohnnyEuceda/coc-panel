/**
 * Responsabilidad de monitoreo: quién tuvo cada proceso en su pantalla y cuándo.
 * La pantalla Monitoreo envía un latido cada minuto; cada latido alarga el tramo
 * (usuario, proceso, desde, hasta). Un viaje fue "monitoreado por" quienes
 * tengan un tramo de su proceso que se cruce con [salida, llegada].
 */

/** Si pasan más de 3 minutos sin latido, el siguiente abre un tramo nuevo. */
export const TOLERANCIA_LATIDO_MIN = 3;

/** Operador que monitoreó un viaje y en qué horario (dentro del viaje). */
export interface MonitorDeViaje {
  readonly id: number;
  readonly numero: number;
  readonly nombreCompleto: string;
  readonly desde: string;
  readonly hasta: string;
}
