/** Grupo de informes del Calendario de Monitoreo (1, 2, 3 → A1, B2, ...). */
export interface GrupoInforme {
  readonly id: number;
  readonly codigo: string;
  readonly nombre: string;
}

/** Proceso: entidad global que engloba viajes (Granel, Pollo Vivo, ...). */
export interface Proceso {
  readonly id: number;
  readonly codigo: string;
  readonly nombre: string;
  readonly color: string;
  readonly grupo: GrupoInforme | null;
  /** URL de la bitácora del día con marcadores {dd} {MM} {yyyy} {Mes}. */
  readonly plantillaBitacora: string | null;
  readonly orden: number;
}
