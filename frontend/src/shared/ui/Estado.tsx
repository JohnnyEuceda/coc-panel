import type { CSSProperties } from 'react';

/** Etiqueta Activo / Inactivo. */
export function EtiquetaEstado({ activo }: { activo: boolean }) {
  return <span className={`estado ${activo ? 'estado--activo' : 'estado--inactivo'}`}>{activo ? 'Activo' : 'Inactivo'}</span>;
}

/** Interruptor Activo / Inactivo para formularios. */
export function InterruptorActivo({ activo, onCambiar }: { activo: boolean; onCambiar: (v: boolean) => void }) {
  return (
    <label className="interruptor">
      <input type="checkbox" checked={activo} onChange={(e) => onCambiar(e.target.checked)} />
      <span className="interruptor__pista" aria-hidden />
      <span>{activo ? 'Activo' : 'Inactivo'}</span>
    </label>
  );
}

/** Insignia con el color del proceso. */
export function InsigniaProceso({ nombre, color, tenue }: { nombre: string; color: string; tenue?: boolean }) {
  return (
    <span className={`insignia ${tenue ? 'insignia--tenue' : ''}`} style={{ '--color-proceso': color } as CSSProperties}>
      {nombre}
    </span>
  );
}
