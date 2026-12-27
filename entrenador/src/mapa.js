// Mapa muscular de la semana: figura propia de frente y de espalda. El relleno acompaña al número, nunca lo reemplaza.
import { CFG, GRUPOS, SUB_PIERNAS } from './config.js';

const espejo = d => `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 120 0)"/>`;
const CUERPO = '<circle cx="60" cy="21" r="13"/><path d="M53 32h14v9l17 6q11 4 13 17l5 33 5 31-7 3-9-31-6-25-1 24 1 21 2 38-3 34-2 34 1 21H65l-3-52-2-38-2 38-3 52H37l1-21-2-34-3-34 2-38 1-21-1-24-6 25-9 31-7-3 5-31 5-33q2-13 13-17l17-6z"/>';
const FRENTE = {
  hombros: espejo('M80 46q14 3 16 19l-6 3q-9-5-12-15z'), pecho: espejo('M62 48h14q3 12 11 19-4 11-15 11-7 0-10-4z'), biceps: espejo('M90 70l7-3 4 23-7 4q-5-11-4-24z'), abdomen: '<path d="M50 80q10 5 20 0l2 34q-5 12-12 14-7-2-12-14z"/>',
  cuadriceps: espejo('M63 130q12-3 17-14 6 25 2 57l-6 9H67q-4-27-4-52z'), pantorrillas: espejo('M68 194h13l-2 30h-9q-3-15-2-30z'),
};
const ATRAS = {
  hombros: espejo('M80 46q14 3 16 19l-6 3q-9-5-12-15z'), espalda: '<path d="M60 40q8 6 17 8 2 12 10 20-3 24-14 38l-13 6-13-6Q36 92 33 68q8-8 10-20 9-2 17-8z"/>', triceps: espejo('M90 70l7-3 4 23-7 4q-5-11-4-24z'),
  gluteos: espejo('M62 115q12-5 20 1 4 13 1 22-10 7-21 1z'), isquios: espejo('M63 144q10 4 20-1 1 20-3 39H67q-4-20-4-38z'), pantorrillas: espejo('M67 188q8-4 14 0 3 16-3 32h-7q-6-15-4-32z'),
};
/** Meta de la semana: la del grupo, o la parte que le toca dentro de «piernas». */
export const metaDe = g => SUB_PIERNAS.includes(g) ? CFG.seriesSubObjetivo : CFG.seriesSemanaObjetivo;
/** 0 sin trabajo, 1 en camino, 2 cumplida, 3 por encima del máximo de referencia. */
export const nivelDe = (g, n = 0) => !n ? 0 : n < metaDe(g) ? 1 : n > CFG.seriesSemanaMax ? 3 : 2;
export function mapa(v) {
  const vista = (M, t, x) => `<g transform="translate(${x} 0)"><g class="cuerpo">${CUERPO}</g>${Object.entries(M).map(([g, d]) => `<g class="zona" data-a="musculo" data-x="${g}">${d}</g>`).join('')}${Object.entries(M).map(([g, d]) => `<g class="mz m${nivelDe(g, v[g])}" data-a="musculo" data-x="${g}"><title>${GRUPOS[g]}</title>${d}</g>`).join('')}<text x="60" y="256" text-anchor="middle">${t}</text></g>`;
  return `<svg class="mapa" viewBox="0 0 250 262" aria-hidden="true"><defs><pattern id="raya" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--sup2)"/><rect width="2.6" height="6" fill="var(--lk)"/></pattern></defs>${vista(FRENTE, 'Frente', 0)}${vista(ATRAS, 'Espalda', 130)}</svg>`;
}
