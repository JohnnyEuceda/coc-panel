/**
 * Paleta "zen" del COC para identificar procesos: tonos apagados y sobrios.
 * Todos admiten texto blanco encima (insignias) en modo día y noche.
 */
export const PALETA: readonly { nombre: string; hex: string }[] = [
  { nombre: 'Salvia', hex: '#4f8a6e' },
  { nombre: 'Terracota', hex: '#b8694a' },
  { nombre: 'Mostaza', hex: '#9c7a2e' },
  { nombre: 'Rosa palo', hex: '#a85f7f' },
  { nombre: 'Lavanda', hex: '#6f65a3' },
  { nombre: 'Azul acero', hex: '#46709e' },
  { nombre: 'Petróleo', hex: '#2f7f88' },
  { nombre: 'Ladrillo', hex: '#a8524a' },
  { nombre: 'Ciruela', hex: '#83588f' },
  { nombre: 'Jade', hex: '#2f8070' },
  { nombre: 'Oliva', hex: '#6b7a39' },
  { nombre: 'Índigo', hex: '#555c9c' },
  { nombre: 'Frambuesa', hex: '#a24a62' },
  { nombre: 'Tierra', hex: '#8c6440' },
  { nombre: 'Cielo', hex: '#3f7fa6' },
  { nombre: 'Grafito', hex: '#5a6572' },
];

export const PATRON_HEX = /^#[0-9a-f]{6}$/i;
