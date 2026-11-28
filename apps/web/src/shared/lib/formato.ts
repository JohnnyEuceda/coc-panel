/** 125 s → "02:05"; 3725 s → "1:02:05". */
export function formatearDuracion(segundosTotales: number): string {
  const s = Math.max(0, Math.floor(segundosTotales));
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  const segundos = s % 60;
  const mmss = `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
  return horas > 0 ? `${horas}:${mmss}` : mmss;
}

/** 135 → "2 h 15 min"; 8 → "8 min". */
export function formatearMinutos(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Hora corta local, p. ej. "14:05". */
export function formatearHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** "28/11/2026 14:05" */
export function formatearFechaHora(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-HN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** Valor para <input type="datetime-local"> en hora local. */
export function aDatetimeLocal(fecha: Date): string {
  const desfase = fecha.getTimezoneOffset() * 60_000;
  return new Date(fecha.getTime() - desfase).toISOString().slice(0, 16);
}
