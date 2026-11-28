/** Para buscar: mayúsculas, sin tildes y solo letras/números ("tcb-1028" → "TCB1028"). */
export function normalizarBusqueda(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

/** ¿Alguno de los textos contiene la búsqueda? Búsqueda vacía = todo coincide. */
export function coincide(busqueda: string, ...textos: (string | null | undefined)[]): boolean {
  const q = normalizarBusqueda(busqueda);
  return q === '' || textos.some((t) => normalizarBusqueda(t).includes(q));
}

/** Orden alfabético en español. */
export function compararTexto(a: string, b: string): number {
  return a.localeCompare(b, 'es', { sensitivity: 'base' });
}
