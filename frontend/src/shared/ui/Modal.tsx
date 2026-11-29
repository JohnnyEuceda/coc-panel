import { useEffect, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BotonIcono } from './BotonIcono';
import { IconoCerrar } from './iconos';

interface Props {
  titulo: string;
  icono?: LucideIcon;
  onCerrar: () => void;
  children: ReactNode;
  /** Botones del pie. Para enviar un formulario usa <button type="submit" form="id-del-form">. */
  pie?: ReactNode;
  ancho?: number;
}

/** Pila de modales abiertos: Escape solo cierra el de arriba. */
const pila: symbol[] = [];

/** Ventana modal reutilizable. Escape cierra la ventana superior. */
export function Modal({ titulo, icono: Icono, onCerrar, children, pie, ancho = 760 }: Props) {
  useEffect(() => {
    const yo = Symbol(titulo);
    pila.push(yo);
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pila[pila.length - 1] === yo) onCerrar();
    };
    window.addEventListener('keydown', alPresionar);
    return () => {
      window.removeEventListener('keydown', alPresionar);
      pila.splice(pila.indexOf(yo), 1);
    };
  }, [onCerrar, titulo]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="modal__contenido" style={{ width: `min(${ancho}px, 100%)` }}>
        <header className="modal__cabecera">
          <h2>
            {Icono && <Icono size={18} strokeWidth={1.75} />}
            {titulo}
          </h2>
          <BotonIcono icono={IconoCerrar} etiqueta="Cerrar" onClick={onCerrar} />
        </header>
        <div className="modal__cuerpo">{children}</div>
        {pie && <footer className="modal__pie">{pie}</footer>}
      </div>
    </div>
  );
}
