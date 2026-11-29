/**
 * Exportación de la vista actual (con sus filtros) a Excel (.xlsx) o PDF.
 * Las librerías se cargan solo al exportar (import dinámico) para no hacer
 * más pesada la app.
 */
export type FormatoExportacion = 'xlsx' | 'pdf';

export interface ColumnaExportacion<T> {
  titulo: string;
  valor: (fila: T) => string | number | null | undefined;
  /** Ancho aproximado en caracteres para Excel. */
  ancho?: number;
}

export interface OpcionesExportacion<T> {
  titulo: string;
  /** Sin extensión; se le agrega fecha y hora. */
  nombreArchivo: string;
  columnas: ColumnaExportacion<T>[];
  filas: readonly T[];
  /** Texto bajo el título del PDF (p. ej. "3 filtros aplicados"). */
  detalle?: string;
}

const dos = (n: number) => String(n).padStart(2, '0');

function sello(fecha = new Date()): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}_${dos(fecha.getHours())}${dos(fecha.getMinutes())}`;
}

/** Valores listos para exportar: vacío → null; el PDF no admite algunos símbolos. */
export function valorCelda(v: string | number | null | undefined): string | number | null {
  if (v === null || v === undefined || v === '') return null;
  return v;
}

const textoPdf = (v: string | number | null | undefined) =>
  v === null || v === undefined ? '' : String(v).replace(/→/g, '->').replace(/·/g, '-');

export async function exportarExcel<T>(o: OpcionesExportacion<T>): Promise<void> {
  const { default: escribirXlsx } = await import('write-excel-file');
  const encabezado = o.columnas.map((c) => ({ value: c.titulo, fontWeight: 'bold' as const }));
  const cuerpo = o.filas.map((fila) =>
    o.columnas.map((c) => {
      const v = valorCelda(c.valor(fila));
      if (v === null) return null;
      return typeof v === 'number' ? { type: Number, value: v } : { type: String, value: v };
    }),
  );
  await escribirXlsx([encabezado, ...cuerpo], {
    columns: o.columnas.map((c) => ({ width: c.ancho ?? 18 })),
    fileName: `${o.nombreArchivo}_${sello()}.xlsx`,
  });
}

export async function exportarPdf<T>(o: OpcionesExportacion<T>): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
  const generado = new Date().toLocaleString('es-HN', { hour12: false });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(textoPdf(o.titulo), 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110);
  const linea = [`COC Panel - CMI`, `Generado ${generado}`, `${o.filas.length} registros`, o.detalle].filter(Boolean);
  doc.text(textoPdf(linea.join('  |  ')), 40, 54);

  autoTable(doc, {
    startY: 66,
    head: [o.columnas.map((c) => textoPdf(c.titulo))],
    body: o.filas.map((fila) => o.columnas.map((c) => textoPdf(c.valor(fila)))),
    styles: { fontSize: 7.5, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { fillColor: [22, 22, 22], textColor: 255 },
    alternateRowStyles: { fillColor: [244, 244, 244] },
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      const pagina = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(140);
      doc.text(`Pagina ${pagina}`, doc.internal.pageSize.getWidth() - 80, doc.internal.pageSize.getHeight() - 20);
    },
  });

  doc.save(`${o.nombreArchivo}_${sello()}.pdf`);
}

export function exportar<T>(formato: FormatoExportacion, o: OpcionesExportacion<T>): Promise<void> {
  return formato === 'xlsx' ? exportarExcel(o) : exportarPdf(o);
}
