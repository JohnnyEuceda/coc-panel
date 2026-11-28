/**
 * Paleta del COC: los tonos que ya usan los procesos más complementos.
 * Todos son tonos "600": se leen bien con texto blanco en modo día y noche.
 */
export const PALETA: readonly { nombre: string; hex: string }[] = [
  { nombre: 'Verde', hex: '#16a34a' },
  { nombre: 'Naranja', hex: '#ea580c' },
  { nombre: 'Ámbar', hex: '#ca8a04' },
  { nombre: 'Rosa', hex: '#db2777' },
  { nombre: 'Violeta', hex: '#7c3aed' },
  { nombre: 'Azul', hex: '#2563eb' },
  { nombre: 'Cian', hex: '#0891b2' },
  { nombre: 'Rojo', hex: '#dc2626' },
  { nombre: 'Púrpura', hex: '#9333ea' },
  { nombre: 'Verde azulado', hex: '#0d9488' },
  { nombre: 'Lima', hex: '#65a30d' },
  { nombre: 'Índigo', hex: '#4f46e5' },
  { nombre: 'Carmesí', hex: '#e11d48' },
  { nombre: 'Café', hex: '#b45309' },
  { nombre: 'Celeste', hex: '#0284c7' },
  { nombre: 'Pizarra', hex: '#475569' },
];

export const PATRON_HEX = /^#[0-9a-f]{6}$/i;
