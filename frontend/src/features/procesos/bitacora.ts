const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/**
 * Arma el enlace a la bitácora del día a partir de la plantilla del proceso.
 * Marcadores: {dd} día, {MM} mes en número, {yyyy} año, {Mes} nombre del mes.
 * Ej.: ".../1.%20Granel/{yyyy}/{MM}%20{Mes}/Control%20de%20Tiempo%20Granel%20{dd}-{MM}-{yyyy}.xlsx"
 */
export function enlaceBitacoraDelDia(plantilla: string, fecha: Date): string {
  return plantilla
    .replaceAll('{dd}', dosDigitos(fecha.getDate()))
    .replaceAll('{MM}', dosDigitos(fecha.getMonth() + 1))
    .replaceAll('{yyyy}', String(fecha.getFullYear()))
    .replaceAll('{Mes}', encodeURIComponent(MESES[fecha.getMonth()]!));
}
