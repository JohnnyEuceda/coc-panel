/** Conteos de un proceso para las tarjetas del panel. */
export interface ResumenProceso {
  readonly id: number;
  readonly nombre: string;
  readonly color: string;
  readonly enRuta: number;
  readonly detenidos: number;
  readonly hoy: number;
  readonly semana: number;
  readonly mes: number;
  readonly anio: number;
}

export interface Totales {
  readonly enRuta: number;
  readonly detenidos: number;
  readonly hoy: number;
  readonly semana: number;
  readonly mes: number;
  readonly anio: number;
}

export interface Resumen {
  readonly porProceso: ResumenProceso[];
  readonly totales: Totales;
}

/** Suma los conteos de todos los procesos. */
export function sumarTotales(procesos: readonly ResumenProceso[]): Totales {
  const cero: Totales = { enRuta: 0, detenidos: 0, hoy: 0, semana: 0, mes: 0, anio: 0 };
  return procesos.reduce<Totales>(
    (t, p) => ({
      enRuta: t.enRuta + p.enRuta,
      detenidos: t.detenidos + p.detenidos,
      hoy: t.hoy + p.hoy,
      semana: t.semana + p.semana,
      mes: t.mes + p.mes,
      anio: t.anio + p.anio,
    }),
    cero,
  );
}

export interface RepositorioResumen {
  porProceso(): Promise<ResumenProceso[]>;
}
