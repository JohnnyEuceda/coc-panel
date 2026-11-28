/**
 * Avisos al monitor: sonido y notificación del sistema operativo.
 * Los navegadores solo permiten sonido después de una interacción del usuario,
 * por eso el contexto de audio se "despierta" en el primer clic.
 */
let contextoAudio: AudioContext | null = null;

export function prepararAudio(): void {
  if (!contextoAudio) contextoAudio = new AudioContext();
  if (contextoAudio.state === 'suspended') void contextoAudio.resume();
}

/** Tres pitidos cortos. Más agudos si es un aviso urgente. */
export function sonarAlerta(urgente: boolean): void {
  if (!contextoAudio) return;
  const frecuencia = urgente ? 1046 : 784;
  for (let i = 0; i < 3; i++) {
    const inicio = contextoAudio.currentTime + i * 0.3;
    const oscilador = contextoAudio.createOscillator();
    const volumen = contextoAudio.createGain();
    oscilador.type = 'square';
    oscilador.frequency.value = frecuencia;
    volumen.gain.setValueAtTime(0.15, inicio);
    volumen.gain.exponentialRampToValueAtTime(0.001, inicio + 0.25);
    oscilador.connect(volumen).connect(contextoAudio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.25);
  }
}

export function notificacionesDisponibles(): boolean {
  return 'Notification' in window;
}

export async function pedirPermisoNotificaciones(): Promise<NotificationPermission> {
  if (!notificacionesDisponibles()) return 'denied';
  return Notification.requestPermission();
}

export function notificar(titulo: string, cuerpo: string, etiqueta: string): void {
  if (!notificacionesDisponibles() || Notification.permission !== 'granted') return;
  new Notification(titulo, { body: cuerpo, tag: etiqueta, requireInteraction: true });
}
