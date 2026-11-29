import { useEffect, useRef } from 'react';
import { Modal } from '../../shared/ui/Modal';
import { IconoUnidades } from '../../shared/ui/iconos';
import { ALTO, ANCHO, avanzar, dibujar, estadoInicial, puntaje, saltar, type Estado } from './motorJuego';

export const CREDITO = 'Desarrollado por Johnny Marcel Euceda Gutiérrez - SAI Honduras 2027';
const CLAVE_RECORD = 'coc.juego.record';

/** Easter egg: mini juego del camioncito (se abre con triple clic en el pie de Configuración). */
export function JuegoCamion({ onCerrar }: { onCerrar: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const estado = useRef<Estado>(estadoInicial());
  const record = useRef<number>(Number(localStorage.getItem(CLAVE_RECORD) ?? 0));

  useEffect(() => {
    const ctx = lienzo.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    let cuadro = 0;

    const ciclo = () => {
      const e = estado.current;
      const estabaTerminado = e.terminado;
      avanzar(e);
      if (e.terminado && !estabaTerminado && puntaje(e) > record.current) {
        record.current = puntaje(e);
        localStorage.setItem(CLAVE_RECORD, String(record.current));
      }
      dibujar(ctx, e, record.current);
      cuadro = requestAnimationFrame(ciclo);
    };
    cuadro = requestAnimationFrame(ciclo);

    const accion = () => {
      if (estado.current.terminado) {
        estado.current = estadoInicial();
        estado.current.iniciado = true;
      } else {
        saltar(estado.current);
      }
    };
    const teclado = (ev: KeyboardEvent) => {
      if (ev.code === 'Space' || ev.code === 'ArrowUp' || ev.code === 'Enter') {
        ev.preventDefault();
        accion();
      }
    };
    // Evita que la barra espaciadora "pulse" un botón con foco (p. ej. cerrar).
    const soltar = (ev: KeyboardEvent) => {
      if (ev.code === 'Space') ev.preventDefault();
    };
    (document.activeElement as HTMLElement | null)?.blur();
    window.addEventListener('keydown', teclado);
    window.addEventListener('keyup', soltar);
    const canvas = lienzo.current;
    canvas?.addEventListener('pointerdown', accion);

    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('keydown', teclado);
      window.removeEventListener('keyup', soltar);
      canvas?.removeEventListener('pointerdown', accion);
    };
  }, []);

  return (
    <Modal titulo="Camioncito COC" icono={IconoUnidades} onCerrar={onCerrar} ancho={720}>
      <canvas ref={lienzo} width={ANCHO} height={ALTO} className="juego" aria-label="Mini juego: el camión salta los obstáculos" />
      <p className="nota centrado">Espacio, flecha arriba o clic para saltar · Esc para salir</p>
      <p className="credito">{CREDITO}</p>
    </Modal>
  );
}
