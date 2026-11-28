import { useEffect, type ReactNode } from 'react';

interface Props {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  /** Botones del pie. Para enviar un formulario usa <button type="submit" form="id-del-form">. */
  pie?: ReactNode;
  ancho?: number;
}

/** Ventana modal reutilizable. Escape cierra. */
export function Modal({ titulo, onCerrar, children, pie, ancho = 760 }: Props) {
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [onCerrar]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="modal__contenido" style={{ width: `min(${ancho}px, 100%)` }}>
        <header className="modal__cabecera">
          <h2>{titulo}</h2>
          <button type="button" className="boton boton--fantasma" onClick={onCerrar} aria-label="Cerrar">
            ✕
          </button>
        </header>
        <div className="modal__cuerpo">{children}</div>
        {pie && <footer className="modal__pie">{pie}</footer>}
      </div>
    </div>
  );
}
