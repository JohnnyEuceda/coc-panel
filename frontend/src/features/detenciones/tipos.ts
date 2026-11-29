export interface Umbral {
  minutos: number;
  mensaje: string;
}

export interface UmbralConfigurado extends Umbral {
  id: number;
  /** null = regla global */
  procesoId: number | null;
}

export interface DetencionActiva {
  id: number;
  inicioEn: string;
  motivo: string | null;
}
