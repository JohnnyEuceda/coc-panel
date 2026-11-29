import { useState } from 'react';
import type { FormatoExportacion } from '../lib/exportar';
import { useSesion } from '../../features/acceso/sesion';
import { IconoExcel, IconoPdf, TAM_ICONO } from './iconos';

interface Props {
  /** Exporta la vista actual en el formato pedido. */
  onExportar: (formato: FormatoExportacion) => Promise<void>;
  deshabilitado?: boolean;
}

/** Botones "Excel" y "PDF" para exportar la vista actual (con sus filtros). */
export function BotonExportar({ onExportar, deshabilitado }: Props) {
  const [ocupado, setOcupado] = useState<FormatoExportacion | null>(null);
  // Exportar es un permiso del rol; sin él, los botones no aparecen.
  const { puede } = useSesion();
  if (!puede('exportar')) return null;

  const ejecutar = async (formato: FormatoExportacion) => {
    setOcupado(formato);
    try {
      await onExportar(formato);
    } catch (e) {
      window.alert(`No se pudo exportar: ${(e as Error).message}`);
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="exportar" role="group" aria-label="Exportar la vista actual">
      <span className="exportar__etiqueta">Exportar</span>
      <button
        className="boton boton--fantasma"
        onClick={() => void ejecutar('xlsx')}
        disabled={deshabilitado || ocupado !== null}
        title="Descargar la vista actual en Excel (.xlsx)"
      >
        <IconoExcel size={TAM_ICONO} /> {ocupado === 'xlsx' ? 'Generando…' : 'Excel'}
      </button>
      <button
        className="boton boton--fantasma"
        onClick={() => void ejecutar('pdf')}
        disabled={deshabilitado || ocupado !== null}
        title="Descargar la vista actual en PDF"
      >
        <IconoPdf size={TAM_ICONO} /> {ocupado === 'pdf' ? 'Generando…' : 'PDF'}
      </button>
    </div>
  );
}
