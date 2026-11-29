/**
 * Motor del mini juego "Camioncito COC" (easter egg). Lógica pura y dibujo
 * en un canvas de baja resolución (estilo 8/16 bits) que luego se escala.
 * Sin dependencias de React para poder probar la lógica por separado.
 */
export const ANCHO = 320;
export const ALTO = 120;
const SUELO = 96; // y de la carretera
const GRAVEDAD = 0.55;
const SALTO = -8.6;

export interface Obstaculo {
  x: number;
  tipo: 'cono' | 'barril' | 'conos';
  ancho: number;
  alto: number;
}

export interface Estado {
  camionY: number;
  velocidadY: number;
  obstaculos: Obstaculo[];
  velocidad: number;
  distancia: number;
  siguienteEn: number;
  fotograma: number;
  terminado: boolean;
  iniciado: boolean;
}

export function estadoInicial(): Estado {
  return {
    camionY: SUELO,
    velocidadY: 0,
    obstaculos: [],
    velocidad: 2.6,
    distancia: 0,
    siguienteEn: 90,
    fotograma: 0,
    terminado: false,
    iniciado: false,
  };
}

export const puntaje = (e: Estado) => Math.floor(e.distancia / 6);

export function saltar(e: Estado): void {
  if (e.terminado) return;
  e.iniciado = true;
  if (e.camionY >= SUELO) e.velocidadY = SALTO;
}

const DIMENSIONES: Record<Obstaculo['tipo'], { ancho: number; alto: number }> = {
  cono: { ancho: 7, alto: 11 },
  barril: { ancho: 9, alto: 13 },
  conos: { ancho: 16, alto: 11 },
};

/** Avanza un fotograma: física, obstáculos y choque. */
export function avanzar(e: Estado, aleatorio: () => number = Math.random): void {
  if (!e.iniciado || e.terminado) return;
  e.fotograma++;
  e.distancia += e.velocidad;
  e.velocidad = Math.min(7, 2.6 + e.distancia / 2500);

  e.velocidadY += GRAVEDAD;
  e.camionY = Math.min(SUELO, e.camionY + e.velocidadY);
  if (e.camionY >= SUELO) e.velocidadY = 0;

  for (const o of e.obstaculos) o.x -= e.velocidad;
  e.obstaculos = e.obstaculos.filter((o) => o.x + o.ancho > -4);

  e.siguienteEn -= e.velocidad;
  if (e.siguienteEn <= 0) {
    const r = aleatorio();
    const tipo: Obstaculo['tipo'] = r < 0.5 ? 'cono' : r < 0.8 ? 'barril' : 'conos';
    e.obstaculos.push({ x: ANCHO + 4, tipo, ...DIMENSIONES[tipo] });
    e.siguienteEn = 70 + aleatorio() * 110 + e.velocidad * 6;
  }

  // Caja del camión con margen (choques "justos").
  const cx1 = 22;
  const cx2 = 46;
  const cy2 = e.camionY;
  const cy1 = cy2 - 15;
  e.terminado = e.obstaculos.some((o) => {
    const ox1 = o.x + 1;
    const ox2 = o.x + o.ancho - 1;
    const oy1 = SUELO - o.alto + 2;
    return cx2 > ox1 && cx1 < ox2 && cy2 > oy1 && cy1 < SUELO;
  });
}

// ---------------------------------------------------------------------------
// Dibujo (pixel art con rectángulos)
// ---------------------------------------------------------------------------
const NARANJA = '#f39200';

function rect(c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function dibujarCamion(c: CanvasRenderingContext2D, y: number, fotograma: number) {
  const x = 20;
  const base = y - 16;
  // Furgón (gris CMI) con franja naranja
  rect(c, '#575756', x, base, 17, 11);
  rect(c, '#6b6b6a', x, base, 17, 2);
  rect(c, NARANJA, x, base + 6, 17, 2);
  // Cabina naranja
  rect(c, NARANJA, x + 18, base + 2, 9, 9);
  rect(c, '#ffb547', x + 18, base + 2, 9, 1);
  rect(c, '#9fd3f5', x + 22, base + 3, 4, 3); // ventana
  rect(c, '#2b2b2b', x, base + 11, 27, 2); // chasis
  rect(c, '#ffe08a', x + 26, base + 8, 1, 2); // faro
  // Ruedas que "giran"
  const giro = Math.floor(fotograma / 4) % 2;
  for (const rx of [x + 3, x + 12, x + 21]) {
    rect(c, '#111111', rx, base + 12, 4, 4);
    rect(c, '#8a8a8a', rx + 1 + giro, base + 13 + giro, 1, 1);
  }
}

function dibujarObstaculo(c: CanvasRenderingContext2D, o: Obstaculo) {
  const y = SUELO - o.alto;
  if (o.tipo === 'barril') {
    rect(c, '#2f6fb3', o.x, y, o.ancho, o.alto);
    rect(c, '#ffffff', o.x, y + 3, o.ancho, 2);
    rect(c, '#ffffff', o.x, y + 8, o.ancho, 2);
    rect(c, '#1e4f85', o.x, y, o.ancho, 1);
    return;
  }
  const conos = o.tipo === 'conos' ? [o.x, o.x + 9] : [o.x];
  for (const cx of conos) {
    rect(c, NARANJA, cx + 2, y, 3, 3);
    rect(c, '#ffffff', cx + 1, y + 3, 5, 2);
    rect(c, NARANJA, cx + 1, y + 5, 5, 3);
    rect(c, '#3a3a3a', cx, y + 8, 7, 3);
  }
}

/** Dibuja el fotograma. Alterna día y noche cada 400 puntos. */
export function dibujar(c: CanvasRenderingContext2D, e: Estado, record: number): void {
  const p = puntaje(e);
  const noche = Math.floor(p / 400) % 2 === 1;
  rect(c, noche ? '#0b1430' : '#8fd0ff', 0, 0, ANCHO, ALTO);

  // Estrellas o sol
  if (noche) {
    for (let i = 0; i < 18; i++) rect(c, '#e8ecff', (i * 53 + 17) % ANCHO, (i * 29) % 50 + 4, 1, 1);
    rect(c, '#f4f1c9', 270, 12, 8, 8);
  } else {
    rect(c, '#ffd84a', 268, 10, 10, 10);
  }

  // Montañas con parallax
  const desplazamiento = (e.distancia * 0.2) % 80;
  c.fillStyle = noche ? '#18264d' : '#5aa66a';
  for (let i = -1; i < 6; i++) {
    const bx = i * 80 - desplazamiento;
    c.beginPath();
    c.moveTo(bx, SUELO);
    c.lineTo(bx + 40, SUELO - 34);
    c.lineTo(bx + 80, SUELO);
    c.fill();
  }

  // Carretera con línea discontinua
  rect(c, noche ? '#2a2a2a' : '#4a4a4a', 0, SUELO, ANCHO, ALTO - SUELO);
  rect(c, noche ? '#3a3a3a' : '#5c5c5c', 0, SUELO, ANCHO, 2);
  const linea = (e.distancia % 24) | 0;
  for (let x = -linea; x < ANCHO; x += 24) rect(c, '#ffd84a', x, SUELO + 11, 12, 2);

  for (const o of e.obstaculos) dibujarObstaculo(c, o);
  dibujarCamion(c, e.camionY, e.fotograma);

  // Marcador
  c.fillStyle = noche ? '#ffffff' : '#1a1a1a';
  c.font = 'bold 8px monospace';
  c.textAlign = 'right';
  c.fillText(`RECORD ${String(record).padStart(5, '0')}  ${String(p).padStart(5, '0')}`, ANCHO - 6, 10);

  c.textAlign = 'center';
  if (!e.iniciado) {
    c.fillText('ESPACIO O CLIC PARA ARRANCAR', ANCHO / 2, 50);
  } else if (e.terminado) {
    c.fillText('¡CHOQUE! · ESPACIO PARA REINTENTAR', ANCHO / 2, 50);
  }
}
