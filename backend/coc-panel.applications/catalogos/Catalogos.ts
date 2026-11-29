/**
 * Opciones del formulario de viaje para UN proceso. Modelo de lectura.
 * Solo trae lo que las reglas permiten: motoristas autorizados, activos y fuera
 * de lista negra; unidades del proceso; orígenes y destinos habilitados.
 */
export interface OpcionMotorista {
  readonly id: number;
  readonly nombre: string;
  readonly telefono: string;
  readonly empresaId: number;
  readonly empresa: string;
}

export interface OpcionUnidad {
  readonly id: number;
  readonly placa: string;
  readonly registro: string | null;
  readonly tipo: string;
  readonly empresaId: number;
  readonly empresa: string;
}

export interface OpcionPlantel {
  readonly id: number;
  readonly nombre: string;
}

export interface OpcionesViaje {
  readonly motoristas: OpcionMotorista[];
  readonly unidades: OpcionUnidad[];
  readonly origenes: OpcionPlantel[];
  readonly destinos: OpcionPlantel[];
}

/** Ids que deben incluirse aunque ya no cumplan (al editar un viaje viejo). */
export interface IncluirEnOpciones {
  readonly motoristaId?: number;
  readonly unidadId?: number;
  readonly origenId?: number;
  readonly destinoId?: number;
}

export interface RepositorioCatalogos {
  opcionesViaje(procesoId: number, incluir: IncluirEnOpciones): Promise<OpcionesViaje>;
}
