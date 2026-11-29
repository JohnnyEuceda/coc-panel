import type { LucideIcon } from 'lucide-react';
import { TAM_ICONO } from './iconos';

interface Props {
  icono: LucideIcon;
  /** Texto para el tooltip y lectores de pantalla. */
  etiqueta: string;
  onClick: () => void;
  peligro?: boolean;
  disabled?: boolean;
}

/** Botón cuadrado solo con icono (acciones de tabla: editar, borrar, etc.). */
export function BotonIcono({ icono: Icono, etiqueta, onClick, peligro, disabled }: Props) {
  return (
    <button
      type="button"
      className={`boton-icono ${peligro ? 'boton-icono--peligro' : ''}`}
      onClick={onClick}
      title={etiqueta}
      aria-label={etiqueta}
      disabled={disabled}
    >
      <Icono size={TAM_ICONO} strokeWidth={1.75} />
    </button>
  );
}
