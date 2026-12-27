// Ilustraciones originales: maniquí articulado + equipo, dibujado en SVG a partir de poses.
// Ángulos en grados: 0 = hacia abajo, 90 = hacia la derecha, 180 = hacia arriba.
const RAD = Math.PI / 180;
const L = { torso: 46, brazo: 27, ante: 25, muslo: 38, pierna: 36, pie: 15 };
const pto = (p, l, a) => [p[0] + l * Math.sin(a * RAD), p[1] + l * Math.cos(a * RAD)];
const ang = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]) / RAD;
const lerp = (a, b, t) => {
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t));
  if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = k in b ? lerp(a[k], b[k], t) : a[k]; return o; }
  return a;
};
const n1 = v => Math.round(v * 10) / 10;

// Cinemática inversa: s = +1 codo (se flexiona hacia adelante), -1 rodilla (hacia atrás)
function ik(p, q, a, b, s) {
  const base = ang(p, q), d = Math.min(Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.abs(a - b) + 1), a + b - 0.05);
  const A = Math.acos((a * a + d * d - b * b) / (2 * a * d)) / RAD, B = Math.acos((b * b + d * d - a * a) / (2 * b * d)) / RAD;
  return [base - s * A, base + s * B];
}
function extremidad(o, spec, a, b, s) {
  let v = spec;
  if (!Array.isArray(spec)) v = ik(o, spec.r ? [o[0] + spec.r[0], o[1] + spec.r[1]] : [spec.x, spec.y], a, b, s);
  const m = pto(o, a, v[0]);
  return { a1: v[0], a2: v[1], m, f: pto(m, b, v[1]) };
}
export function resolver(p) {
  const s = pto(p.h, p.tl ?? L.torso, p.t), ul = L.brazo * (p.ul ?? 1), fl = L.ante * (p.fl ?? 1);
  const J = { h: p.h, s, t: p.t, cab: pto(s, p.cu ?? 17, p.t + (p.n || 0)) };
  J.br = extremidad(s, p.arm, ul, fl, 1); J.br2 = extremidad([s[0] + 3, s[1] - 1], p.arm2 || p.arm, ul, fl, 1);
  J.pi = extremidad(p.h, p.leg, L.muslo, L.pierna, -1); J.pi2 = extremidad([p.h[0] + 2, p.h[1]], p.leg2 || p.leg, L.muslo, L.pierna, -1);
  J.pf = p.pf ?? 90; J.pf2 = p.pf2 ?? J.pf;
  return J;
}

// --- Trazos básicos ---
function capsula(p, r1, q, r2, fill, extra = '') {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(a + Math.PI / 2), s = Math.sin(a + Math.PI / 2);
  return `<path d="M${n1(p[0] + c * r1)} ${n1(p[1] + s * r1)}A${r1} ${r1} 0 0 1 ${n1(p[0] - c * r1)} ${n1(p[1] - s * r1)}L${n1(q[0] - c * r2)} ${n1(q[1] - s * r2)}A${r2} ${r2} 0 0 1 ${n1(q[0] + c * r2)} ${n1(q[1] + s * r2)}Z" fill="${fill}" ${extra}/>`;
}
const V = n => `var(--f-${n})`;
const lin = (p, q, w = 4, c = V('maq'), x = '') => `<line x1="${n1(p[0])}" y1="${n1(p[1])}" x2="${n1(q[0])}" y2="${n1(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const cir = (p, r, c, x = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${c}" ${x}/>`;
const rec = (x, y, w, h, c, r = 2, e = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${e}/>`;
const gira = (s, a, p) => `<g transform="rotate(${n1(a)} ${n1(p[0])} ${n1(p[1])})">${s}</g>`;
const cable = (p, q) => lin(p, q, 1.6, V('cable'));

// Músculo resaltado sobre un segmento, del lado anterior (+1) o posterior (-1)
function musculo(o, a, l, desde, hasta, lado, gr, k, corr = 1) {
  const nx = Math.cos(a * RAD) * lado * corr, ny = -Math.sin(a * RAD) * lado * corr;
  const p = pto(o, l * desde, a), q = pto(o, l * hasta, a), d = gr;
  return `<path d="M${n1(p[0])} ${n1(p[1])}Q${n1((p[0] + q[0]) / 2 + nx * d * 2.1)} ${n1((p[1] + q[1]) / 2 + ny * d * 2.1)} ${n1(q[0])} ${n1(q[1])}Q${n1((p[0] + q[0]) / 2 + nx * d * .1)} ${n1((p[1] + q[1]) / 2 + ny * d * .1)} ${n1(p[0])} ${n1(p[1])}Z" fill="${V('mus')}" opacity="${k}" stroke="${V('mus')}" stroke-width="1.5" stroke-linejoin="round"/>`;
}
function musculos(J, lista, capa) {
  return lista.map(m => {
    const k = m.endsWith('*') ? .38 : .95; m = m.replace('*', '');
    const T = J.t, H = J.h;
    const def = {
      pecho: ['torso', () => musculo(H, T, L.torso, .58, .95, 1, 6, k, -1)],
      espalda: ['torso', () => musculo(H, T, L.torso, .38, .98, -1, 6, k, -1)],
      lumbar: ['torso', () => musculo(H, T, L.torso, .02, .45, -1, 5, k, -1)],
      abdomen: ['torso', () => musculo(H, T, L.torso, .05, .56, 1, 5, k, -1)],
      gluteo: ['pierna', () => cir([H[0] - (-Math.cos(T * RAD)) * 5, H[1] - Math.sin(T * RAD) * 5], 7.5, V('mus'), `opacity="${k}"`)],
      hombro: ['brazo', () => cir(J.s, 6.6, V('mus'), `opacity="${k}"`)],
      biceps: ['brazo', () => musculo(J.s, J.br.a1, L.brazo, .25, .95, 1, 4.6, k)],
      triceps: ['brazo', () => musculo(J.s, J.br.a1, L.brazo, .15, .95, -1, 4.6, k)],
      antebrazo: ['brazo', () => musculo(J.br.m, J.br.a2, L.ante, .05, .7, 1, 3.6, k)],
      cuadriceps: ['pierna', () => musculo(H, J.pi.a1, L.muslo, .15, .96, 1, 6, k)],
      isquios: ['pierna', () => musculo(H, J.pi.a1, L.muslo, .2, .95, -1, 5.6, k)],
      gemelo: ['pierna', () => musculo(J.pi.m, J.pi.a2, L.pierna, .08, .66, -1, 5, k)],
    }[m];
    return def && def[0] === capa ? def[1]() : '';
  }).join('');
}
const pie = (t, a, c) => { const q = pto(t, L.pie, a), tal = pto(t, 4, a - 180); return capsula([tal[0], tal[1]], 4, [q[0], q[1]], 2.6, c); };
function pierna(o, P, pf, piel, corto, zap) {
  const medio = pto(o, L.muslo * .62, P.a1);
  return capsula(P.m, 6.4, P.f, 4, piel) + pie(P.f, pf, zap) + capsula(o, 10, P.m, 6.6, piel) + capsula(o, 10.6, medio, 9, corto);
}
function brazo(o, B, piel, manga) {
  return capsula(o, 6.4, B.m, 4.6, piel) + capsula(B.m, 4.7, B.f, 3.2, piel) + cir(B.f, 4, piel) + capsula(o, 7.2, pto(o, 9, B.a1), 6.6, manga);
}
function cabeza(c, t, nn) {
  const T = t + (nn || 0), fx = -Math.cos(T * RAD), fy = Math.sin(T * RAD), ux = Math.sin(T * RAD), uy = Math.cos(T * RAD);
  return cir(c, 9.4, V('piel')) + cir([c[0] + fx * 9, c[1] + fy * 9], 2, V('piel')) +
    `<path d="M${n1(c[0] + fx * 5 + ux * 8.6)} ${n1(c[1] + fy * 5 + uy * 8.6)}A9.9 9.9 0 0 ${Math.cos(0) ? 0 : 1} ${n1(c[0] - fx * 9.4 - ux * 3)} ${n1(c[1] - fy * 9.4 - uy * 3)}Q${n1(c[0] - fx * 1 + ux * 2)} ${n1(c[1] - fy * 1 + uy * 2)} ${n1(c[0] + fx * 5 + ux * 8.6)} ${n1(c[1] + fy * 5 + uy * 8.6)}Z" fill="${V('pelo')}"/>`;
}
function cuerpoLado(J, mus, nn) {
  const pecho = pto(J.h, L.torso * .8, J.t);
  let s = brazo([J.s[0] + 3, J.s[1] - 1], J.br2, V('piel2'), V('camisa2')) + '@A2@';
  s += pierna([J.h[0] + 2, J.h[1]], J.pi2, J.pf2, V('piel2'), V('corto2'), V('zap2'));
  s += capsula(J.s, 5, J.cab, 5, V('piel')) + cabeza(J.cab, J.t, nn);
  s += capsula(J.h, 10.4, pecho, 12.4, V('camisa')) + capsula(pecho, 12.4, J.s, 8.5, V('camisa'));
  s += musculos(J, mus, 'torso');
  s += pierna(J.h, J.pi, J.pf, V('piel'), V('corto'), V('zap')) + musculos(J, mus, 'pierna');
  s += '@M@' + brazo(J.s, J.br, V('piel'), V('camisa')) + musculos(J, mus, 'brazo');
  return s;
}

// --- Vista de frente (o desde arriba para movimientos acostados) ---
export function resolverFrente(p) {
  const x = p.h[0], y = p.h[1], tl = p.tl ?? L.torso, J = { x, y, tl, sy: y - tl, lados: [] };
  for (const s of [1, -1]) {
    const o = [x + s * 17, J.sy + 2], [a, b] = p.arm;
    const e = pto(o, L.brazo * (p.ul ?? 1), a * s), m = pto(e, L.ante * (p.fl ?? 1), b * s);
    const c = [x + s * 7, y], k = [x + s * (p.kx ?? 10), y + (p.ky ?? 37)], t = [x + s * (p.tx ?? 13), y + (p.ty ?? 73)];
    J.lados.push({ s, o, e, m, c, k, t });
  }
  J.cab = [x, J.sy - 14 + (p.cy || 0)];
  return J;
}
function cuerpoFrente(J, mus, p) {
  const k = m => mus.includes(m) ? .95 : mus.includes(m + '*') ? .38 : 0, { x, y, sy } = J;
  let s = '';
  for (const l of J.lados) {
    s += capsula(l.k, 6.2, l.t, 4, V('piel')) + capsula([l.t[0], l.t[1] + 2], 4.4, [l.t[0] + l.s * 4, l.t[1] + 5], 4, V('zap'));
    s += capsula(l.c, 9.6, l.k, 6.6, V('piel')) + capsula(l.c, 10, lerp(l.c, l.k, .55), 9, V('corto'));
  }
  const cab = cir(J.cab, 9.4, V('piel')) + `<path d="M${x - 9.6} ${n1(J.cab[1] + 1)}A9.6 9.6 0 0 1 ${x + 9.6} ${n1(J.cab[1] + 1)}Q${x + 6} ${n1(J.cab[1] - 5)} ${x} ${n1(J.cab[1] - 4.5)}Q${x - 6} ${n1(J.cab[1] - 5)} ${x - 9.6} ${n1(J.cab[1] + 1)}Z" fill="${V('pelo')}"/>`;
  if (!p.cy) s += capsula([x, sy + 2], 4.6, J.cab, 4.6, V('piel')) + cab;
  s += `<path d="M${x - 17} ${n1(sy - 4)}Q${x} ${n1(sy - 8)} ${x + 17} ${n1(sy - 4)}Q${x + 23} ${n1(sy + 2)} ${x + 17} ${n1(sy + J.tl * .4)}L${x + 12} ${y + 4}Q${x} ${y + 9} ${x - 12} ${y + 4}L${x - 17} ${n1(sy + J.tl * .4)}Q${x - 23} ${n1(sy + 2)} ${x - 17} ${n1(sy - 4)}Z" fill="${V('camisa')}"/>`;
  const el = (cx, cy, rx, ry, op, r = 0) => op ? `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${rx}" ry="${ry}" fill="${V('mus')}" opacity="${op}" transform="rotate(${r} ${n1(cx)} ${n1(cy)})"/>` : '';
  for (const q of [1, -1]) s += el(x + q * 8, sy + 9, 8, 6, k('pecho'), -12 * q) + el(x + q * 11, sy + 14, 5, 13, k('espalda'), 8 * q);
  s += '@M@';
  for (const l of J.lados) {
    s += capsula(l.o, 6.6, l.e, 4.7, V('piel')) + capsula(l.e, 4.7, l.m, 3.3, V('piel')) + cir(l.m, 4, V('piel')) + capsula(l.o, 7.4, lerp(l.o, l.e, .35), 6.7, V('camisa'));
    s += el(l.o[0], l.o[1], 6.8, 6.8, k('hombro')) + (k('triceps') ? capsula(lerp(l.o, l.e, .45), 3.4, lerp(l.o, l.e, .9), 2.6, V('mus'), `opacity="${k('triceps')}"`) : '');
  }
  if (p.cy) s += cab;
  return s;
}

// --- Equipo ---
const suelo = (y = 185) => `<line x1="8" y1="${y}" x2="232" y2="${y}" stroke="${V('suelo')}" stroke-width="3" stroke-linecap="round"/>`;
const mancO = p => cir(p, 8.5, V('hierro')) + cir(p, 5.6, V('hierro2')) + cir(p, 2, V('hierro'));
const mancL = (p, a) => gira(rec(p[0] - 8, p[1] - 1.8, 16, 3.6, V('hierro2'), 1) + rec(p[0] - 13, p[1] - 6.5, 7, 13, V('hierro')) + rec(p[0] + 6, p[1] - 6.5, 7, 13, V('hierro')), a, p);
const barO = (p, r = 17) => cir(p, r, V('disco')) + cir(p, r - 4, 'none', `stroke="${V('disco2')}" stroke-width="1.5"`) + cir(p, 5, V('disco2')) + cir(p, 2.4, V('hierro'));
const almoh = (p, q, w = 8) => lin(p, q, w, V('tap'));
const banco = (x0, x1, y) => lin([x0 + 12, y + 5], [x0 + 12, 183]) + lin([x1 - 12, y + 5], [x1 - 12, 183]) + lin([x0 + 4, 183], [x0 + 20, 183]) + lin([x1 - 20, 183], [x1 - 4, 183]) + almoh([x0 + 4, y + 4], [x1 - 4, y + 4], 8);
// Banco con respaldo a `inc` grados; bisagra en (x,y); asiento hacia la derecha
const bancoInc = (x, y, inc, largo = 66, asiento = 34) => {
  const q = [x - largo * Math.cos(inc * RAD), y - largo * Math.sin(inc * RAD)], m = lerp([x, y], q, .55);
  return lin([x - 4, y + 3], [x - 4, 183]) + lin([x + asiento - 8, y + 4], [x + asiento - 8, 183]) + lin([x - 26, 183], [x + asiento + 4, 183]) + (inc > 12 ? lin([m[0], m[1] + 3], [x - 14, 181], 3) : lin([q[0] + 14, q[1] + 6], [q[0] + 14, 183])) + almoh([x + 2, y], [x + asiento, y - (inc > 20 ? 2 : 0)]) + almoh([x - 4, y - 3], q);
};
const torre = (x, t, alza = 20, y0 = 14) => {
  let s = lin([x - 11, y0], [x - 11, 183]) + lin([x + 11, y0], [x + 11, 183]) + lin([x - 13, y0], [x + 13, y0], 5) + lin([x - 16, 183], [x + 16, 183], 5);
  for (let i = 0; i < 9; i++) { const sube = i < 4 ? alza * t : 0; s += rec(x - 9, 118 + i * 6.8 - sube, 18, 5.6, i === 3 ? V('mus') : V('placa'), 1); }
  return s + cable([x, y0 + 4], [x, 118 - alza * t]);
};
const poleaR = p => cir(p, 5.5, V('maq')) + cir(p, 2.2, V('tap'));
const jaula = x => lin([x, 26], [x, 183], 5) + lin([x - 12, 183], [x + 16, 183], 5);
const gancho = (x, y) => lin([x, y], [x + 7, y], 4) + lin([x + 7, y], [x + 7, y - 6], 3);
const rodillo = p => cir(p, 7, V('tap')) + cir(p, 2.2, V('maq'));

// --- Poses reutilizables ---
const PIE = { x: 118, y: 180 };
const parado = { h: [118, 106.5], t: 180, leg: PIE };
const colgado = [3, 6];
const bisagra = { h: [94, 113], t: 118, leg: { x: 112, y: 180 } };
const supinoBanco = { h: [128, 124], t: 270, leg: { x: 166, y: 180 } };
const supinoSuelo = { h: [128, 173], t: 270, leg: { x: 164, y: 180 } };
const sentado = { h: [94, 130], t: 181, leg: { x: 138, y: 180 } };
const maqPress = J => lin([122, 30], [58, 30], 5) + lin([122, 30], [J.br.f[0] + 5, J.br.f[1] - 6]) + lin([J.br.f[0] + 5, J.br.f[1] - 10], [J.br.f[0], J.br.f[1] + 6], 4);
const asientoResp = (x = 78, y = 141) => lin([x + 14, y + 4], [x + 14, 183]) + almoh([x + 4, y], [x + 38, y]) + almoh([x + 1, y - 12], [x + 1, 76]);
const prensaRiel = lin([58, 180], [186, 52], 5) + lin([186, 52], [186, 183], 5) + lin([40, 183], [198, 183], 5);
const plataforma = (J, d = 9) => { const f = J.pi.f, c = [f[0] + d * .7 - 6, f[1] - d * .7 - 6]; return lin([c[0] - 15, c[1] - 15], [c[0] + 17, c[1] + 17], 6) + barO([c[0] + 18, c[1] - 14], 14); };
const asientoPrensa = almoh([46, 128], [80, 162]) + almoh([84, 165], [100, 160]) + lin([70, 158], [64, 182]);
const smithRiel = lin([96, 14], [96, 183], 4) + lin([84, 183], [110, 183], 5);
const cinta = (J, p) => cable(p, J.br.f);
// Banda elástica: línea morada continua por los puntos dados
const ban = (...l) => `<path d="M${l.map(p => p.map(n1).join(' ')).join('L')}" fill="none" stroke="${V('ban')}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const pisa = J => [J.pi.f[0] + 6, 183], manosF = J => ban(J.lados[0].m, J.lados[1].m);
const estocada = { t: 176, leg: { x: 124, y: 180 }, leg2: { x: 62, y: 174 }, pf2: 28, arm: [28, 160] };
// Mat visto de lado, y punto de la planta del pie donde se apoya la banda
const matD = () => rec(26, 183, 188, 6, V('mat'), 3), planta = (f, a, d = 1) => { const q = pto(f, 6, a); return [q[0] + 4 * Math.cos(a * RAD) * -d, q[1] + 4 * Math.sin(a * RAD) * d]; };
const cuatro = { h: [98, 138], t: 101, n: -8, leg: [0, -88], leg2: [0, -88], pf: -90, pf2: -90, arm: { x: 146, y: 181 }, arm2: { x: 149, y: 181 } };
const plancha = { h: [110, 151], t: 113, n: -8, leg: { x: 42, y: 179 }, leg2: { x: 42, y: 179 }, arm: { x: 154, y: 182 }, arm2: { x: 156, y: 182 }, pf: 25, pf2: 25 };
const unPie = { leg: { x: 150, y: 180 }, pf: 90, pf2: 170 };
const sentadoSuelo = { h: [78, 172], leg: { x: 150, y: 172 }, pf: 165 };

// v: vista ('s' lado, 'f' frente, 'a' desde arriba); a/b: pose inicial y final; at/de: equipo detrás/delante; ma: en la mano; mv: punto cuya trayectoria se dibuja
export const ESCENAS = {
  // PECHO
  press_maquina: { a: { ...sentado, arm: { r: [17, 9] } }, b: { ...sentado, arm: { r: [49, 6] } }, at: (J, t) => torre(42, t) + lin([42, 30], [122, 30], 5) + asientoResp(), de: maqPress, mus: ['pecho', 'triceps*', 'hombro*'] },
  press_banca_barra: { a: { ...supinoBanco, arm: { r: [2, -51] }, ul: 1 }, b: { ...supinoBanco, arm: [62, 176], ul: .6 }, at: () => jaula(66) + gancho(66, 78) + banco(56, 140, 136), ma: J => barO(J.br.f), mus: ['pecho', 'triceps*', 'hombro*'] },
  press_banca_mancuernas: { a: { ...supinoBanco, arm: { r: [2, -51] }, ul: 1 }, b: { ...supinoBanco, arm: [62, 178], ul: .6 }, at: () => banco(56, 140, 136), ma: J => mancO(J.br.f), mus: ['pecho', 'triceps*', 'hombro*'] },
  press_inclinado_mancuernas: { a: { h: [116, 134], t: 238, leg: { x: 158, y: 180 }, arm: { r: [6, -50] }, ul: 1 }, b: { h: [116, 134], t: 238, leg: { x: 158, y: 180 }, arm: [48, 176], ul: .7 }, at: () => bancoInc(110, 148, 32), ma: J => mancO(J.br.f), mus: ['pecho', 'hombro*', 'triceps*'] },
  press_inclinado_barra: { a: { h: [116, 134], t: 238, leg: { x: 158, y: 180 }, arm: { r: [6, -50] }, ul: 1 }, b: { h: [116, 134], t: 238, leg: { x: 158, y: 180 }, arm: [48, 176], ul: .7 }, at: () => jaula(56) + gancho(56, 70) + bancoInc(110, 148, 32), ma: J => barO(J.br.f), mus: ['pecho', 'hombro*', 'triceps*'] },
  press_suelo_mancuernas: { a: { ...supinoSuelo, arm: { r: [2, -51] }, ul: 1 }, b: { ...supinoSuelo, arm: [72, 178], ul: .7 }, ma: J => mancO(J.br.f), mus: ['pecho', 'triceps*'] },
  aperturas_banco: { v: 'a', a: { h: [120, 128], arm: [-68, -68], ul: .3, fl: .3 }, b: { h: [120, 128], arm: [98, 104], ul: 1, fl: .92 }, at: () => rec(103, 44, 34, 92, V('tap'), 6), ma: (J, l) => mancL(l.m, 90), mus: ['pecho', 'hombro*'] },
  aperturas_suelo: { v: 'a', a: { h: [120, 128], arm: [-68, -68], ul: .3, fl: .3 }, b: { h: [120, 128], arm: [98, 104], ul: 1, fl: .85 }, at: () => rec(82, 26, 76, 168, V('col'), 8), ma: (J, l) => mancL(l.m, 90), mus: ['pecho', 'hombro*'] },
  flexiones: { a: { h: [110, 151], t: 113, n: -8, leg: { x: 42, y: 179 }, arm: { x: 154, y: 182 }, pf: 25 }, b: { h: [115, 171], t: 97, n: -4, leg: { x: 42, y: 179 }, arm: { x: 154, y: 182 }, pf: 25 }, mv: 's', mus: ['pecho', 'triceps*', 'abdomen*'] },
  flexiones_rodillas: { a: { h: [101, 158], t: 118, n: -10, leg: [-66, -112], arm: { x: 146, y: 182 }, pf: 200 }, b: { h: [103, 170], t: 96, n: -6, leg: [-84, -112], arm: { x: 146, y: 182 }, pf: 200 }, mv: 's', mus: ['pecho', 'triceps*'] },
  flexiones_elevadas: { a: { h: [92, 132], t: 132, n: -10, leg: { x: 42, y: 179 }, arm: { x: 145, y: 146 }, pf: 25 }, b: { h: [101, 144], t: 119, n: -6, leg: { x: 42, y: 179 }, arm: { x: 145, y: 146 }, pf: 25 }, at: () => banco(130, 196, 150), mv: 's', mus: ['pecho', 'triceps*'] },
  pec_deck: { v: 'f', a: { h: [120, 134], arm: [92, 178], kx: 17, ky: 12, tx: 17, ty: 46 }, b: { h: [120, 134], arm: [-62, 178], ul: .5, fl: 1, kx: 17, ky: 12, tx: 17, ty: 46 }, at: () => lin([120, 20], [120, 183], 6) + lin([60, 20], [180, 20], 6) + rec(104, 66, 32, 74, V('tap'), 5) + almoh([100, 142], [140, 142], 9), ma: (J, l) => lin([l.s * 50 + 120, 22], [l.e[0], l.m[1] - 8], 4) + almoh([l.e[0] + l.s * 5, l.e[1] - 2], [l.m[0] + l.s * 5, l.m[1]], 7), mus: ['pecho'] },
  cruce_polea: { v: 'f', a: { h: [120, 107], arm: [112, 118] }, b: { h: [120, 107], arm: [14, -26], ul: 1, fl: .85 }, at: J => lin([18, 12], [18, 183], 7) + lin([222, 12], [222, 183], 7) + lin([18, 12], [222, 12], 5) + poleaR([24, 26]) + poleaR([216, 26]) + J.lados.map(l => cable([120 + l.s * 96, 26], l.m)).join(''), ma: (J, l) => lin([l.m[0] - 5, l.m[1]], [l.m[0] + 5, l.m[1]], 4), mus: ['pecho'] },
  fondos: { a: { h: [112, 105], t: 176, leg: [10, -70], arm: { x: 116, y: 110 }, pf: 10 }, b: { h: [102, 128], t: 160, leg: [10, -70], arm: { x: 116, y: 110 }, pf: 10 }, at: () => lin([80, 114], [156, 114], 5) + lin([88, 114], [88, 183]) + lin([150, 114], [150, 183]), mv: 's', mus: ['pecho', 'triceps', 'hombro*'] },
  // ESPALDA
  jalon: { a: { h: [108, 134], t: 184, leg: { x: 146, y: 180 }, arm: { r: [10, -49] } }, b: { h: [108, 134], t: 191, leg: { x: 146, y: 180 }, arm: { r: [17, 3] } }, at: (J, t) => torre(186, t, 28) + lin([186, 14], [112, 14], 5) + poleaR([116, 18]) + cable([116, 20], [J.br.f[0], J.br.f[1] - 3]) + lin([110, 150], [110, 183]) + almoh([92, 146], [128, 146]) + lin([174, 128], [142, 118], 4), de: () => rodillo([140, 117]), ma: J => cir(J.br.f, 5, V('hierro')), mus: ['espalda', 'biceps*'] },
  jalon_neutro: { a: { h: [108, 134], t: 184, leg: { x: 146, y: 180 }, arm: { r: [14, -48] } }, b: { h: [108, 134], t: 195, leg: { x: 146, y: 180 }, arm: { r: [21, 8] } }, at: (J, t) => torre(186, t, 28) + lin([186, 14], [112, 14], 5) + poleaR([116, 18]) + cable([116, 20], [J.br.f[0], J.br.f[1] - 12]) + lin([110, 150], [110, 183]) + almoh([92, 146], [128, 146]) + lin([174, 128], [142, 118], 4), de: () => rodillo([140, 117]), ma: J => { const m = J.br.f; return `<path d="M${n1(m[0])} ${n1(m[1] - 13)}L${n1(m[0] - 7)} ${n1(m[1] + 4)}H${n1(m[0] + 7)}Z" fill="none" stroke="${V('hierro')}" stroke-width="3" stroke-linejoin="round"/>`; }, mus: ['espalda', 'biceps*'] },
  dominadas: { a: { h: [114, 116], t: 180, leg: [22, -72], arm: { x: 120, y: 20 }, pf: 0 }, b: { h: [112, 84], t: 187, leg: [22, -72], arm: { x: 120, y: 20 }, pf: 0 }, at: () => lin([62, 14], [62, 183], 6) + lin([48, 183], [196, 183], 5) + lin([62, 20], [128, 20], 5), ma: () => cir([120, 20], 5, V('hierro')), mv: 's', mus: ['espalda', 'biceps*'] },
  remo_una_mano: { a: { h: [96, 116], t: 104, n: 6, leg: { x: 100, y: 180 }, leg2: [8, -92], pf2: -80, arm: [2, 3], arm2: { x: 152, y: 150 } }, b: { h: [96, 116], t: 104, n: 6, leg: { x: 100, y: 180 }, leg2: [8, -92], pf2: -80, arm: [-68, 4], arm2: { x: 152, y: 150 } }, at: () => banco(52, 170, 154), ma: J => mancL(J.br.f, 0), mus: ['espalda', 'biceps*'] },
  remo_una_mano_libre: { a: { h: [92, 114], t: 115, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [0, 2], arm2: { x: 130, y: 134 } }, b: { h: [92, 114], t: 115, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-62, 4], arm2: { x: 130, y: 134 } }, ma: J => mancL(J.br.f, 0), mus: ['espalda', 'biceps*'] },
  remo_inclinado_mancuernas: { a: { ...bisagra, arm: [0, 2] }, b: { ...bisagra, arm: [-60, 6] }, ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mus: ['espalda', 'biceps*', 'lumbar*'] },
  remo_barra: { a: { ...bisagra, arm: [-4, -2] }, b: { ...bisagra, arm: [-58, 0] }, ma: J => barO(J.br.f, 15), mus: ['espalda', 'biceps*', 'lumbar*'] },
  remo_polea: { a: { h: [78, 146], t: 174, leg: { x: 144, y: 160 }, arm: { r: [49, 12] }, pf: 150 }, b: { h: [78, 146], t: 183, leg: { x: 144, y: 160 }, arm: { r: [17, 30] }, pf: 150 }, at: (J, t) => torre(204, t, 22, 50) + poleaR([182, 118]) + cable([182, 118], J.br.f) + lin([182, 118], [193, 118], 4) + lin([50, 160], [190, 176], 5) + lin([66, 160], [66, 183]) + almoh([54, 158], [98, 158]) + lin([152, 176], [160, 146], 5), ma: J => lin([J.br.f[0] + 3, J.br.f[1] - 7], [J.br.f[0] + 3, J.br.f[1] + 7], 4, V('hierro')), mus: ['espalda', 'biceps*'] },
  remo_maquina: { a: { h: [84, 130], t: 176, leg: { x: 124, y: 180 }, arm: { r: [50, 8] } }, b: { h: [84, 130], t: 176, leg: { x: 124, y: 180 }, arm: { r: [22, 16] } }, at: (J, t) => torre(200, t) + lin([200, 40], [150, 40], 5) + lin([84, 144], [84, 183]) + almoh([68, 141], [104, 141]) + almoh([107, 82], [105, 110]) + lin([109, 96], [132, 96]) + lin([132, 96], [150, 183]), de: J => lin([150, 40], [J.br.f[0] + 4, J.br.f[1]]) + lin([J.br.f[0], J.br.f[1] - 8], [J.br.f[0], J.br.f[1] + 8], 4, V('hierro')), mus: ['espalda', 'biceps*'] },
  pullover_suelo: { a: { ...supinoSuelo, arm: [182, 194] }, b: { ...supinoSuelo, arm: [238, 256] }, ma: J => mancL(J.br.f, 90 - J.br.a2 + 90), mus: ['espalda', 'pecho*', 'triceps*'] },
  jalon_brazos_rectos: { a: { h: [98, 109], t: 160, leg: { x: 108, y: 180 }, arm: [122, 128] }, b: { h: [98, 109], t: 165, leg: { x: 108, y: 180 }, arm: [6, 14] }, at: (J, t) => torre(196, t, 28) + lin([196, 14], [160, 14], 5) + poleaR([164, 18]) + cable([164, 20], J.br.f), ma: J => cir(J.br.f, 5, V('hierro')), mus: ['espalda', 'triceps*'] },
  encogimientos: { a: { ...parado, tl: 46, cu: 17, arm: [2, 2] }, b: { ...parado, tl: 52, cu: 12, arm: [2, 2] }, ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mus: ['espalda', 'hombro*'], pies: 1 },
  // PIERNAS
  sentadilla_copa: { a: { h: [117, 106.5], t: 179, leg: PIE, arm: [28, 160] }, b: { h: [88, 147], t: 156, leg: PIE, arm: [38, 160] }, ma: J => mancL([J.br.f[0] + 3, J.br.f[1]], 90), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  sentadilla_cuerpo: { a: { h: [117, 106.5], t: 179, leg: PIE, arm: [30, 40] }, b: { h: [88, 147], t: 152, leg: PIE, arm: [86, 90] }, mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  sentadilla_barra: { a: { h: [116, 106.5], t: 176, leg: PIE, arm: { r: [5, 4] }, ul: .7, fl: .7 }, b: { h: [84, 145], t: 145, leg: PIE, arm: { r: [5, 4] }, ul: .7, fl: .7 }, at: () => jaula(168) + lin([168, 60], [160, 60], 4) + lin([160, 60], [160, 54], 3) + lin([168, 146], [130, 146], 4), de: J => barO([J.s[0] - 10, J.s[1]], 14), mv: 'h', mus: ['cuadriceps', 'gluteo', 'lumbar*'] },
  sentadilla_smith: { a: { h: [108, 107.5], t: 179, leg: { x: 124, y: 180 }, arm: { r: [5, 4] }, ul: .7, fl: .7 }, b: { h: [98, 145], t: 172, leg: { x: 124, y: 180 }, arm: { r: [5, 4] }, ul: .7, fl: .7 }, at: () => smithRiel + lin([96, 14], [150, 14], 5) + lin([150, 14], [150, 183], 4) + lin([140, 183], [160, 183], 5), de: J => barO([J.s[0] - 10, J.s[1]], 14), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  prensa: { a: { h: [86, 152], t: 224, n: -14, leg: { x: 138, y: 101 }, pf: 225, arm: { r: [38, 34] } }, b: { h: [86, 152], t: 224, n: -14, leg: { x: 112, y: 127 }, pf: 225, arm: { r: [38, 34] } }, at: J => prensaRiel + asientoPrensa + plataforma(J), mv: 't', mus: ['cuadriceps', 'gluteo'] },
  extension_rodilla: { a: { h: [88, 124], t: 186, leg: [90, 2], arm: { r: [18, 47] } }, b: { h: [88, 124], t: 186, leg: [90, 84], arm: { r: [18, 47] } }, at: (J, t) => torre(38, t) + lin([92, 140], [92, 183]) + lin([70, 183], [112, 183], 5) + almoh([72, 136], [120, 136], 9) + almoh([72, 126], [64, 72]) + lin([49, 100], [66, 100]), de: J => { const r = [J.pi.f[0] + 9 * Math.cos(J.pi.a2 * RAD), J.pi.f[1] - 9 * Math.sin(J.pi.a2 * RAD)]; return lin(J.pi.m, r, 4) + rodillo(r) + cir(J.pi.m, 3.4, V('maq')); }, mv: 't', mus: ['cuadriceps'] },
  curl_sentado: { a: { h: [88, 124], t: 187, leg: [88, 78], arm: { r: [18, 47] } }, b: { h: [88, 124], t: 187, leg: [88, -14], arm: { r: [18, 47] } }, at: (J, t) => torre(38, t) + lin([92, 140], [92, 183]) + lin([70, 183], [112, 183], 5) + almoh([72, 136], [114, 136], 9) + almoh([71, 126], [62, 72]) + lin([49, 100], [66, 100]), de: J => { const r = [J.pi.f[0] - 9 * Math.cos(J.pi.a2 * RAD), J.pi.f[1] + 9 * Math.sin(J.pi.a2 * RAD)]; return lin(J.pi.m, r, 4) + rodillo(r) + cir(J.pi.m, 3.4, V('maq')) + rodillo([112, 109]); }, mv: 't', mus: ['isquios', 'gemelo*'] },
  curl_acostado: { a: { h: [112, 122], t: 90, n: 0, leg: [-90, -92], arm: { r: [14, 34] }, pf: -40 }, b: { h: [112, 122], t: 90, leg: [-90, -196], arm: { r: [14, 34] }, pf: -110 }, at: (J, t) => torre(24, t, 20, 60) + almoh([80, 137], [178, 137], 9) + lin([96, 140], [96, 183]) + lin([162, 140], [162, 183]) + lin([32, 183], [176, 183], 5), de: J => { const r = [J.pi.f[0] - 9 * Math.cos(J.pi.a2 * RAD), J.pi.f[1] + 9 * Math.sin(J.pi.a2 * RAD)]; return lin(J.pi.m, r, 4) + rodillo(r) + cir(J.pi.m, 3.4, V('maq')); }, mv: 't', mus: ['isquios', 'gemelo*'] },
  curl_de_pie: { a: { h: [118, 106.5], t: 172, leg: [0, -6], leg2: PIE, arm: { x: 146, y: 90 }, pf: 84 }, b: { h: [118, 106.5], t: 172, leg: [0, -98], leg2: PIE, arm: { x: 146, y: 90 }, pf: -10, pf2: 90 }, at: (J, t) => torre(184, t) + lin([173, 90], [148, 90]) + lin([173, 134], [134, 134]) + almoh([132, 122], [132, 140]), de: J => { const r = [J.pi.f[0] - 9 * Math.cos(J.pi.a2 * RAD), J.pi.f[1] + 9 * Math.sin(J.pi.a2 * RAD)]; return lin(J.pi.m, r, 4) + rodillo(r) + cir(J.pi.m, 3.4, V('maq')); }, mv: 't', mus: ['isquios', 'gemelo*'] },
  rdl_mancuernas: { a: { ...parado, arm: [4, 6] }, b: { h: [90, 113], t: 108, n: 8, leg: PIE, arm: [-8, -6] }, ma: J => mancO(J.br.f), mus: ['isquios', 'gluteo', 'lumbar*'] },
  rdl_barra: { a: { ...parado, arm: [6, 8] }, b: { h: [90, 113], t: 108, n: 8, leg: PIE, arm: [-8, -6] }, ma: J => barO(J.br.f), mus: ['isquios', 'gluteo', 'lumbar*'] },
  zancada_atras: { a: { h: [122, 106.5], t: 180, leg: { x: 124, y: 180 }, leg2: { x: 118, y: 180 }, pf2: 90, arm: [2, 3] }, b: { h: [100, 140], t: 172, leg: { x: 124, y: 180 }, leg2: { x: 56, y: 174 }, pf2: 28, arm: [2, 3] }, ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  bulgara: { a: { h: [110, 109], t: 176, leg: { x: 124, y: 180 }, leg2: { x: 58, y: 138 }, pf2: 250, arm: [2, 3] }, b: { h: [98, 139], t: 162, leg: { x: 124, y: 180 }, leg2: { x: 58, y: 138 }, pf2: 250, arm: [2, 3] }, at: () => banco(20, 72, 146), ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  puente_gluteo: { a: { h: [116, 173], t: 270, leg: { x: 150, y: 180 }, arm: [82, 88] }, b: { h: [113, 156], t: 291, n: -14, leg: { x: 150, y: 180 }, arm: [68, 88] }, mv: 'h', mus: ['gluteo', 'isquios*'] },
  hip_thrust: { a: { h: [115, 161], t: 241, n: 10, leg: { x: 158, y: 180 }, arm: { r: [38, 14] } }, b: { h: [121, 139], t: 270, n: -16, leg: { x: 158, y: 180 }, arm: { r: [42, -6] } }, at: () => banco(40, 92, 150), de: J => barO([J.h[0] + 2, J.h[1] - 14], 17), mv: 'h', mus: ['gluteo', 'isquios*'] },
  // HOMBROS
  press_hombro_maquina: { a: { ...sentado, arm: { r: [15, -6] } }, b: { ...sentado, arm: { r: [9, -49] } }, at: (J, t) => torre(42, t) + asientoResp(), de: J => lin([53, 64], [J.br.f[0] - 2, J.br.f[1]], 4) + lin([J.br.f[0] - 6, J.br.f[1]], [J.br.f[0] + 6, J.br.f[1]], 4, V('hierro')), mus: ['hombro', 'triceps*'] },
  press_hombro_mancuernas: { v: 'f', a: { h: [120, 107], arm: [66, 182] }, b: { h: [120, 107], arm: [160, 186] }, ma: (J, l) => mancL(l.m, 0), mus: ['hombro', 'triceps*'] },
  press_hombro_sentado: { v: 'f', a: { h: [120, 136], arm: [66, 182], kx: 17, ky: 12, tx: 17, ty: 44 }, b: { h: [120, 136], arm: [160, 186], kx: 17, ky: 12, tx: 17, ty: 44 }, at: () => lin([120, 140], [120, 183], 6) + lin([98, 183], [142, 183], 5) + rec(103, 72, 34, 72, V('tap'), 5) + almoh([102, 146], [138, 146], 9), ma: (J, l) => mancL(l.m, 0), mus: ['hombro', 'triceps*'] },
  press_militar_barra: { a: { h: [114, 107], t: 181, leg: { x: 116, y: 180.5 }, arm: { r: [15, 0] } }, b: { h: [114, 107], t: 180, leg: { x: 116, y: 180.5 }, arm: { r: [3, -51] } }, at: () => jaula(172) + lin([172, 66], [164, 66], 4) + lin([164, 66], [164, 60], 3), ma: J => barO(J.br.f, 15), mus: ['hombro', 'triceps*'] },
  elevacion_lateral: { v: 'f', a: { h: [120, 107], arm: [8, 5] }, b: { h: [120, 107], arm: [86, 80] }, ma: (J, l) => mancL(l.m, l.s * (90 - 8)), mus: ['hombro'] },
  elevacion_lateral_polea: { v: 'f', a: { h: [120, 107], arm: [8, 5] }, b: { h: [120, 107], arm: [86, 80] }, uno: 1, at: J => lin([26, 40], [26, 183], 7) + poleaR([32, 174]) + cable([32, 174], J.lados[0].m), ma: (J, l) => lin([l.m[0], l.m[1] - 5], [l.m[0], l.m[1] + 5], 4), mus: ['hombro'] },
  pajaro: { v: 'f', a: { h: [120, 106], tl: 20, cy: 10, arm: [6, -4] }, b: { h: [120, 106], tl: 20, cy: 10, arm: [84, 76] }, ma: (J, l) => mancL(l.m, l.s * 82), mus: ['hombro', 'espalda*'] },
  elevacion_frontal: { a: { ...parado, arm: [4, 6] }, b: { ...parado, arm: [88, 90] }, ma: J => mancO(J.br.f), mus: ['hombro'] },
  face_pull: { a: { h: [104, 107], t: 183, leg: { x: 106, y: 180 }, arm: { r: [51, -4] } }, b: { h: [104, 107], t: 183, leg: { x: 106, y: 180 }, arm: [38, 176], ul: .5, fl: .8 }, at: (J, t) => torre(204, t) + poleaR([190, 54]) + cable([190, 54], J.br.f), ma: J => cir(J.br.f, 4.5, V('hierro')), mus: ['hombro', 'espalda*'] },
  // BÍCEPS
  curl_mancuernas: { a: { ...parado, arm: [0, 12] }, b: { ...parado, arm: [6, 142] }, ma: J => mancO(J.br.f), mus: ['biceps', 'antebrazo*'] },
  curl_martillo: { a: { ...parado, arm: [0, 12] }, b: { ...parado, arm: [6, 142] }, ma: J => mancL(J.br.f, 90 - J.br.a2 + 90), mus: ['biceps', 'antebrazo'] },
  curl_concentrado: { a: { h: [92, 114], t: 122, leg: { x: 88, y: 180 }, leg2: { x: 138, y: 180 }, arm: [0, 4], arm2: { x: 130, y: 134 } }, b: { h: [92, 114], t: 122, leg: { x: 88, y: 180 }, leg2: { x: 138, y: 180 }, arm: [2, 122], arm2: { x: 130, y: 134 } }, ma: J => mancO(J.br.f), mus: ['biceps'] },
  curl_inclinado: { a: { h: [112, 134], t: 216, leg: { x: 154, y: 180 }, arm: [-4, 4] }, b: { h: [112, 134], t: 216, leg: { x: 154, y: 180 }, arm: [2, 138] }, at: () => bancoInc(104, 148, 54), ma: J => mancO(J.br.f), mus: ['biceps'] },
  curl_barra: { a: { ...parado, arm: [0, 14] }, b: { ...parado, arm: [6, 142] }, ma: J => barO(J.br.f, 14), mus: ['biceps', 'antebrazo*'] },
  curl_polea: { a: { h: [104, 106.5], t: 180, leg: { x: 104, y: 180 }, arm: [0, 16] }, b: { h: [104, 106.5], t: 180, leg: { x: 104, y: 180 }, arm: [4, 142] }, at: (J, t) => torre(204, t) + poleaR([186, 176]) + cable([186, 176], J.br.f), ma: J => cir(J.br.f, 4.5, V('hierro')), mus: ['biceps', 'antebrazo*'] },
  // TRÍCEPS
  extension_cabeza: { a: { h: [116, 107.5], t: 180, leg: { x: 116, y: 181 }, arm: [168, 294] }, b: { h: [116, 107.5], t: 180, leg: { x: 116, y: 181 }, arm: [174, 182] }, ma: J => mancL(J.br.f, 90), mus: ['triceps'] },
  patada_triceps: { a: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-76, 6], arm2: { x: 130, y: 134 } }, b: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-76, -74], arm2: { x: 130, y: 134 } }, ma: J => mancL(J.br.f, 90 - J.br.a2 + 90), mus: ['triceps'] },
  extension_suelo: { a: { ...supinoSuelo, arm: [180, 182] }, b: { ...supinoSuelo, arm: [184, 284] }, ma: J => mancL(J.br.f, 90 - J.br.a2 + 90), mus: ['triceps'] },
  press_cerrado_barra: { a: { ...supinoBanco, arm: { r: [8, -50] }, ul: 1 }, b: { ...supinoBanco, arm: [76, 178], ul: .9 }, at: () => jaula(66) + gancho(66, 78) + banco(56, 140, 136), ma: J => barO(J.br.f), mus: ['triceps', 'pecho*'] },
  triceps_polea: { a: { h: [106, 107], t: 174, leg: { x: 108, y: 180 }, arm: [4, 118] }, b: { h: [106, 107], t: 174, leg: { x: 108, y: 180 }, arm: [4, 10] }, at: (J, t) => torre(196, t) + lin([196, 14], [142, 14], 5) + poleaR([146, 18]) + cable([146, 20], J.br.f), ma: J => cir(J.br.f, 4.5, V('hierro')), mus: ['triceps'] },
  flexion_cerrada: { a: { h: [110, 151], t: 113, n: -8, leg: { x: 42, y: 179 }, arm: { x: 148, y: 182 }, pf: 25 }, b: { h: [115, 171], t: 97, n: -4, leg: { x: 42, y: 179 }, arm: { x: 148, y: 182 }, pf: 25 }, mv: 's', mus: ['triceps', 'pecho*'] },
  // PANTORRILLAS
  talones_pie: { a: { ...parado, arm: [2, 3] }, b: { h: [121, 96], t: 180, leg: { x: 121, y: 170 }, pf: 50, arm: [2, 3] }, ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mv: 'h', mus: ['gemelo'] },
  talones_una_pierna: { a: { ...parado, leg2: [18, -70], pf2: 20, arm: [2, 3], arm2: { x: 156, y: 84 } }, b: { h: [121, 96], t: 180, leg: { x: 121, y: 170 }, pf: 50, leg2: [18, -70], pf2: 20, arm: [2, 3], arm2: { x: 156, y: 84 } }, at: () => rec(160, 20, 8, 165, V('suelo'), 1), ma: J => mancL(J.br.f, 0), mv: 'h', mus: ['gemelo'] },
  talones_flexionada: { a: { h: [104, 118], t: 172, leg: PIE, arm: [2, 3] }, b: { h: [108, 109], t: 172, leg: { x: 121.5, y: 170 }, pf: 50, arm: [2, 3] }, ma: J => mancL(J.br.f, 0), m2: J => mancL(J.br2.f, 0), mv: 'h', mus: ['gemelo'] },
  talones_sentado: { a: { h: [88, 136], t: 180, leg: { x: 124, y: 180 }, arm: { r: [34, 38] } }, b: { h: [88, 136], t: 180, leg: { x: 127, y: 171 }, pf: 50, arm: { r: [34, 32] } }, at: () => banco(56, 108, 146), de: J => mancL([J.pi.m[0] - 4, J.pi.m[1] - 10], 0), mv: 'k', mus: ['gemelo'] },
  talones_prensa: { a: { h: [86, 152], t: 224, n: -14, leg: { x: 138, y: 101 }, pf: 250, arm: { r: [38, 34] } }, b: { h: [86, 152], t: 224, n: -14, leg: { x: 136, y: 103 }, pf: 188, arm: { r: [38, 34] } }, at: (J, t) => { const q = pto(J.pi.f, 15, J.pf); return prensaRiel + asientoPrensa + lin([q[0] - 11, q[1] - 19], [q[0] + 27, q[1] + 19], 6) + barO([q[0] + 24, q[1] - 12], 14); }, mv: 't', mus: ['gemelo'] },
  // ABDOMEN
  crunch: { a: { h: [126, 173], t: 270, leg: { x: 160, y: 180 }, arm: [100, 228] }, b: { h: [126, 173], t: 246, n: -12, leg: { x: 160, y: 180 }, arm: [76, 204] }, mv: 's', mus: ['abdomen'] },
  dead_bug: { a: { h: [118, 173], t: 270, leg: [180, 90], leg2: [180, 90], pf: 180, arm: [178, 180], arm2: [178, 180] }, b: { h: [118, 173], t: 270, leg: [106, 100], leg2: [180, 90], pf: 180, arm: [178, 180], arm2: [250, 256] }, mv: 't', mus: ['abdomen'] },
  elevacion_piernas: { a: { h: [112, 173], t: 270, leg: [176, 166], pf: 230, arm: [84, 88] }, b: { h: [112, 173], t: 270, leg: [106, 98], pf: 170, arm: [84, 88] }, mv: 't', mus: ['abdomen'] },
  crunch_polea: { a: { h: [98, 142], t: 164, leg: [6, -90], pf: -90, arm: { r: [16, -14] } }, b: { h: [94, 143], t: 118, n: -14, leg: [10, -90], pf: -90, arm: { r: [22, 6] } }, at: (J, t) => torre(204, t) + lin([204, 14], [144, 14], 5) + poleaR([148, 18]) + cable([148, 20], J.br.f), ma: J => cir(J.br.f, 4.5, V('hierro')), mv: 's', mus: ['abdomen'] },
  // BANDAS
  press_pecho_banda: { a: { ...parado, arm: { r: [17, 11] } }, b: { ...parado, arm: { r: [50, -1] } }, ma: J => ban(J.br.f, [J.s[0] + 4, J.s[1] + 21], [J.s[0] - 13, J.s[1] + 19]), mus: ['pecho', 'triceps*', 'hombro*'] },
  press_inclinado_banda: { a: { ...parado, arm: { r: [16, 8] } }, b: { ...parado, arm: { r: [38, -33] } }, ma: J => ban(J.br.f, [126, 183]), mus: ['pecho', 'hombro*', 'triceps*'] },
  flexiones_banda: { a: { h: [110, 151], t: 113, n: -8, leg: { x: 42, y: 179 }, arm: { x: 154, y: 182 }, pf: 25 }, b: { h: [115, 171], t: 97, n: -4, leg: { x: 42, y: 179 }, arm: { x: 154, y: 182 }, pf: 25 }, de: J => ban([J.br.f[0], J.br.f[1] - 3], [J.s[0] - 3, J.s[1] - 9], [J.s[0] - 12, J.s[1] - 10]), mv: 's', mus: ['pecho', 'triceps*', 'abdomen*'] },
  jalon_banda: { v: 'f', a: { h: [120, 107], arm: [158, 172] }, b: { h: [120, 107], arm: [32, 128] }, de: manosF, mus: ['espalda', 'biceps*'] },
  remo_sentado_banda: { a: { ...sentadoSuelo, t: 172, arm: { r: [49, 14] } }, b: { ...sentadoSuelo, t: 180, arm: { r: [15, 31] } }, ma: J => ban(J.br.f, [J.pi.f[0] + 4, J.pi.f[1] - 9]), mus: ['espalda', 'biceps*'] },
  remo_inclinado_banda: { a: { ...bisagra, arm: [0, 2] }, b: { ...bisagra, arm: [-60, 6] }, ma: J => ban(J.br.f, [116, 183]), mus: ['espalda', 'biceps*', 'lumbar*'] },
  encogimientos_banda: { a: { ...parado, tl: 46, cu: 17, arm: [2, 2] }, b: { ...parado, tl: 52, cu: 12, arm: [2, 2] }, ma: J => ban(J.br.f, [124, 183]), mus: ['espalda', 'hombro*'] },
  sentadilla_banda: { a: { h: [117, 106.5], t: 179, leg: PIE, arm: [28, 160] }, b: { h: [88, 147], t: 156, leg: PIE, arm: [38, 160] }, ma: J => ban([J.br.f[0] + 2, J.br.f[1]], [128, 183]), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  zancada_banda: { a: { h: [98, 112], ...estocada }, b: { h: [98, 141], ...estocada }, ma: J => ban([J.br.f[0] + 2, J.br.f[1]], [132, 183]), mv: 'h', mus: ['cuadriceps', 'gluteo'] },
  rdl_banda: { a: { ...parado, arm: [6, 8] }, b: { h: [90, 113], t: 108, n: 8, leg: PIE, arm: [-8, -6] }, ma: J => ban(J.br.f, [122, 183]), mus: ['isquios', 'gluteo', 'lumbar*'] },
  puente_banda: { a: { h: [116, 173], t: 270, leg: { x: 150, y: 180 }, arm: { x: 124, y: 181 } }, b: { h: [113, 156], t: 291, n: -14, leg: { x: 150, y: 180 }, arm: { x: 124, y: 181 } }, de: J => ban([124, 182], [J.h[0] + 7, J.h[1] - 9], [J.h[0] - 3, J.h[1] - 11]), mv: 'h', mus: ['gluteo', 'isquios*'] },
  press_hombro_banda: { v: 'f', a: { h: [120, 107], arm: [66, 182] }, b: { h: [120, 107], arm: [160, 186] }, ma: (J, l) => ban(l.m, [l.t[0] + l.s * 6, 184]), mus: ['hombro', 'triceps*'] },
  elevacion_lateral_banda: { v: 'f', a: { h: [120, 107], arm: [8, 5] }, b: { h: [120, 107], arm: [86, 80] }, ma: (J, l) => ban(l.m, [l.t[0] + l.s * 6, 184]), mus: ['hombro'] },
  separacion_banda: { v: 'f', a: { h: [120, 107], arm: [60, 20], ul: .35, fl: .3 }, b: { h: [120, 107], arm: [84, 92], ul: 1, fl: 1 }, de: manosF, mus: ['hombro', 'espalda*'] },
  curl_banda: { a: { ...parado, arm: [0, 12] }, b: { ...parado, arm: [6, 142] }, ma: J => ban(J.br.f, [130, 183]), mus: ['biceps', 'antebrazo*'] },
  curl_martillo_banda: { a: { ...parado, arm: [0, 12] }, b: { ...parado, arm: [6, 128] }, ma: J => ban(J.br.f, [130, 183]) + lin([J.br.f[0], J.br.f[1] - 6], [J.br.f[0], J.br.f[1] + 6], 4, V('hierro')), mus: ['biceps', 'antebrazo'] },
  curl_concentrado_banda: { a: { h: [92, 114], t: 122, leg: { x: 88, y: 180 }, leg2: { x: 138, y: 180 }, arm: [0, 4], arm2: { x: 130, y: 134 } }, b: { h: [92, 114], t: 122, leg: { x: 88, y: 180 }, leg2: { x: 138, y: 180 }, arm: [2, 122], arm2: { x: 130, y: 134 } }, ma: J => ban(J.br.f, [144, 183]), mus: ['biceps'] },
  extension_cabeza_banda: { a: { h: [116, 107.5], t: 180, leg: { x: 116, y: 181 }, arm: [168, 294] }, b: { h: [116, 107.5], t: 180, leg: { x: 116, y: 181 }, arm: [174, 182] }, at: J => ban(J.br.f, [J.s[0] - 19, J.s[1] + 8], [106, 183]), mus: ['triceps'] },
  patada_triceps_banda: { a: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-76, 6], arm2: { x: 130, y: 134 } }, b: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-76, -74], arm2: { x: 130, y: 134 } }, ma: J => ban(J.br.f, [142, 183]), mus: ['triceps'] },
  talones_banda: { a: { ...parado, arm: [2, 3] }, b: { h: [121, 96], t: 180, leg: { x: 121, y: 170 }, pf: 50, arm: [2, 3] }, ma: J => ban(J.br.f, [132, 183]), mv: 'h', mus: ['gemelo'] },
  talones_sentado_banda: { a: { ...sentadoSuelo, t: 180, arm: { r: [30, 26] } }, b: { ...sentadoSuelo, t: 180, pf: 112, arm: { r: [30, 26] } }, ma: J => ban(J.br.f, pto(J.pi.f, 15, J.pf)), mv: 'p', mus: ['gemelo'] },
  // Mat, mat con banda y más banda
  crunch_inverso: { a: { h: [118, 173], t: 270, leg: [176, 92], arm: [84, 88] }, b: { h: [112, 165], t: 281, n: -11, leg: [222, 128], arm: [70, 88] }, at: matD, mv: 'k', mus: ['abdomen'] },
  bicicleta: { a: { h: [118, 173], t: 246, n: -12, leg: [152, 74], leg2: [108, 100], pf2: 160, arm: [100, 214] }, b: { h: [118, 173], t: 246, n: -12, leg: [108, 100], leg2: [152, 74], pf: 160, pf2: 90, arm: [100, 214] }, at: matD, mv: 'k', mus: ['abdomen'] },
  rodillas_pecho: { a: { h: [96, 172], t: 212, leg: [106, 98], pf: 160, arm: { x: 60, y: 181 } }, b: { h: [96, 172], t: 198, leg: [146, 50], pf: 120, arm: { x: 62, y: 181 } }, at: matD, mv: 't', mus: ['abdomen'] },
  escaladores: { a: { ...plancha, leg: { x: 42, y: 179 } }, b: { ...plancha, leg: { x: 106, y: 162 }, pf: 60 }, at: matD, mv: 'k', mus: ['abdomen', 'hombro*'] },
  plancha_toques: { a: { ...plancha, arm: { x: 154, y: 182 } }, b: { ...plancha, arm: [44, 212] }, at: matD, mus: ['abdomen', 'hombro*'] },
  bird_dog: { a: { ...cuatro }, b: { ...cuatro, leg: [-84, -88], pf: -20, arm2: [90, 92] }, at: matD, mv: 't', mus: ['abdomen', 'gluteo*', 'lumbar*'] },
  puente_una_pierna: { a: { h: [116, 173], t: 270, ...unPie, leg2: [124, 124], arm: [82, 88] }, b: { h: [113, 156], t: 291, n: -14, ...unPie, leg2: [112, 112], arm: [68, 88] }, at: matD, mv: 'h', mus: ['gluteo', 'isquios*'] },
  patada_gluteo: { a: { ...cuatro }, b: { ...cuatro, leg: [-92, -176], pf: -90 }, at: matD, mv: 't', mus: ['gluteo', 'isquios*'] },
  extension_lumbar: { a: { h: [112, 173], t: 91, leg: [-90, -90], pf: -80, arm: [-86, -88] }, b: { h: [112, 173], t: 108, n: -6, leg: [-97, -97], pf: -90, arm: [-96, -98] }, at: matD, mv: 's', mus: ['lumbar', 'gluteo*'] },
  crunch_banda: { a: { h: [126, 173], t: 270, leg: { x: 160, y: 180 }, arm: { r: [10, -9] } }, b: { h: [126, 173], t: 246, n: -12, leg: { x: 160, y: 180 }, arm: { r: [10, -9] } }, at: matD, de: J => ban(J.br.f, [100, 183]), mv: 's', mus: ['abdomen'] },
  crunch_inverso_banda: { a: { h: [118, 173], t: 270, leg: [176, 92], arm: { x: 122, y: 180 } }, b: { h: [112, 165], t: 281, n: -11, leg: [222, 128], arm: { x: 120, y: 180 } }, at: matD, de: J => ban([134, 183], [J.pi.m[0] + 8, J.pi.m[1] - 4], [J.pi.m[0] + 2, J.pi.m[1] - 9]), mv: 'k', mus: ['abdomen'] },
  dead_bug_banda: { a: { h: [118, 173], t: 270, leg: [178, 92], leg2: [178, 92], pf: 180, arm: [84, 170] }, b: { h: [118, 173], t: 270, leg: [112, 108], leg2: [178, 92], pf: 196, pf2: 180, arm: [84, 170] }, at: (J, t) => matD(J) + ban(J.br.f, planta(J.pi2.f, J.pf2)), de: J => ban(J.br.f, planta(J.pi.f, J.pf)), mv: 't', mus: ['abdomen', 'cuadriceps*'] },
  bird_dog_banda: { a: { ...cuatro }, b: { ...cuatro, leg: [-84, -88], pf: 0, arm2: [90, 92] }, at: J => matD(J) + ban(planta(J.pi.f, J.pf, -1), J.br2.f), mv: 't', mus: ['abdomen', 'gluteo*', 'lumbar*'] },
  puente_una_pierna_banda: { a: { h: [116, 173], t: 270, ...unPie, leg2: [124, 124], arm: { x: 124, y: 181 } }, b: { h: [113, 156], t: 291, n: -14, ...unPie, leg2: [112, 112], arm: { x: 124, y: 181 } }, at: matD, de: J => ban([124, 182], [J.h[0] + 7, J.h[1] - 9], [J.h[0] - 3, J.h[1] - 11]), mv: 'h', mus: ['gluteo', 'isquios*'] },
  patada_gluteo_banda: { a: { ...cuatro, leg: [26, -84], pf: -70 }, b: { ...cuatro, leg: [-84, -88], pf: 0 }, at: J => matD(J) + ban(J.br.f, planta(J.pi.f, J.pf, -1)), mv: 't', mus: ['gluteo', 'isquios*'] },
  prensa_banda: { a: { h: [112, 173], t: 270, leg: [196, 96], leg2: { x: 146, y: 180 }, pf: 186, arm: [84, 168] }, b: { h: [112, 173], t: 270, leg: [130, 124], leg2: { x: 146, y: 180 }, pf: 214, arm: [84, 168] }, at: matD, de: J => ban(J.br.f, planta(J.pi.f, J.pf)), mv: 't', mus: ['cuadriceps', 'gluteo*'] },
  press_suelo_banda: { a: { ...supinoSuelo, arm: { r: [2, -51] }, ul: 1 }, b: { ...supinoSuelo, arm: [72, 178], ul: .7 }, at: matD, de: J => ban(J.br.f, [J.s[0] + 17, 183]), mus: ['pecho', 'triceps*'] },
  aperturas_suelo_banda: { v: 'a', a: { h: [120, 128], arm: [-68, -68], ul: .3, fl: .3 }, b: { h: [120, 128], arm: [98, 104], ul: 1, fl: .85 }, at: J => rec(82, 26, 76, 168, V('col'), 8) + ban(J.lados[0].m, J.lados[0].o, J.lados[1].o, J.lados[1].m), de: J => J.lados.map(l => cir(l.m, 5.5, V('ban'))).join(''), mus: ['pecho', 'hombro*'] },
  jalon_boca_abajo_banda: { v: 'a', a: { h: [120, 134], arm: [160, 172] }, b: { h: [120, 134], arm: [34, 138] }, at: () => rec(82, 8, 76, 186, V('col'), 8), de: manosF, mus: ['espalda', 'biceps*'] },
  aperturas_banda: { v: 'f', a: { h: [120, 107], arm: [86, 92], ul: 1, fl: 1 }, b: { h: [120, 107], arm: [-68, -68], ul: .3, fl: .3 }, at: J => ban(J.lados[0].m, [J.lados[0].o[0], J.lados[0].o[1] + 8], [J.lados[1].o[0], J.lados[1].o[1] + 8], J.lados[1].m), de: J => J.lados.map(l => cir(l.m, 5.5, V('ban'))).join(''), mus: ['pecho', 'hombro*'] },
  remo_una_mano_banda: { a: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [2, 4], arm2: { x: 130, y: 134 } }, b: { h: [90, 114], t: 112, leg: { x: 84, y: 180 }, leg2: { x: 138, y: 180 }, arm: [-72, 10], arm2: { x: 130, y: 134 } }, ma: J => ban(J.br.f, [142, 183]), mus: ['espalda', 'biceps*'] },
  buenos_dias_banda: { a: { ...parado, arm: { r: [11, -2] } }, b: { h: [90, 113], t: 108, n: 8, leg: PIE, arm: { r: [0, 14] } }, ma: J => ban(J.br.f, [124, 183]), mv: 's', mus: ['isquios', 'gluteo', 'lumbar*'] },
  elevacion_frontal_banda: { a: { ...parado, arm: [4, 6] }, b: { ...parado, arm: [88, 90] }, ma: J => ban(J.br.f, [126, 183]), mus: ['hombro'] },
  rotacion_externa_banda: { v: 'f', a: { h: [120, 107], arm: [8, -40], fl: .42 }, b: { h: [120, 107], arm: [8, 82], fl: .95 }, de: manosF, mus: ['hombro'] },
  extension_triceps_banda: { a: { ...parado, arm: [0, 128], arm2: { r: [12, 5] } }, b: { ...parado, arm: [0, 6], arm2: { r: [12, 5] } }, de: J => ban([J.s[0] + 13, J.s[1] + 6], J.br.f), mus: ['triceps'] },
};

// Iguala el formato de ambas poses (ángulos o punto objetivo) para poder interpolarlas.
for (const e of Object.values(ESCENAS)) {
  if (e.v) continue;
  for (const p of [e.a, e.b]) { p.ul ??= 1; p.fl ??= 1; p.pf ??= 90; p.pf2 ??= p.pf; }
  for (const [k, j] of [['arm', 'br'], ['arm2', 'br2'], ['leg', 'pi'], ['leg2', 'pi2']]) {
    if (!e.a[k] || !e.b[k] || Array.isArray(e.a[k]) === Array.isArray(e.b[k])) continue;
    for (const p of [e.a, e.b]) if (!Array.isArray(p[k])) { const x = resolver(p)[j]; p[k] = [x.a1, x.a2]; }
  }
}
const poseEn = (e, t) => lerp(e.a, e.b, t);
const puntoMovil = (e, t) => {
  const p = poseEn(e, t);
  if (e.v) { const J = resolverFrente(p); return J.lados.map(l => l.m); }
  const J = resolver(p); return [{ s: J.s, h: J.h, t: J.pi.f, k: J.pi.m, p: pto(J.pi.f, L.pie, J.pf) }[e.mv] || J.br.f];
};
function flechas(e, inverso) {
  const N = 14, out = [], base = puntoMovil(e, 0);
  base.forEach((_, i) => {
    if (e.uno && i) return;
    let pts = []; for (let j = 0; j <= N; j++) pts.push(puntoMovil(e, j / N)[i]);
    if (inverso) pts.reverse();
    const a = pts[0], b = pts[N], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 3) return;
    // desplaza la flecha hacia un lado para que no tape el segmento que se mueve
    const lado = e.v ? (a[0] + b[0] >= 240 ? 1 : -1) : 1;
    const dx = ((b[1] - a[1]) / d) * 0, off = e.v ? [lado * 13, -4] : e.mv === 'h' ? [34, 0] : Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? [19, 0] : [0, -17];
    pts = pts.map(p => [p[0] + off[0] + dx, p[1] + off[1]]);
    if (d < 16) { const m = lerp(pts[0], pts[N], .5), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; pts = [[m[0] - u[0] * 11, m[1] - u[1] * 11], m, [m[0] + u[0] * 11, m[1] + u[1] * 11]]; }
    const f = pts[pts.length - 1], g = pts[pts.length - 2 - (pts.length > 5 ? 1 : 0)], w = Math.atan2(f[1] - g[1], f[0] - g[0]);
    const P = k => `${n1(f[0] + 8 * Math.cos(w + k))} ${n1(f[1] + 8 * Math.sin(w + k))}`;
    const linea = `<path d="M${pts.map(p => p.map(n1).join(' ')).join('L')}" fill="none" stroke="${V('fle')}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    out.push(linea + `<path d="M${P(0)}L${P(2.3)}L${P(-2.3)}Z" fill="${V('fle')}" stroke="${V('fle')}" stroke-width="2" stroke-linejoin="round"/>`);
  });
  return out.join('');
}

/** Dibuja un ejercicio. t: avance 0..1; flecha: 'ida' | 'vuelta' | null; soloEquipo: sin persona. */
export function dibujar(id, { t = 0, flecha = null, soloEquipo = false, titulo = '' } = {}) {
  const e = ESCENAS[id]; if (!e) return '';
  const p = poseEn(e, t); let s = e.v === 'a' ? '' : suelo();
  if (e.v) {
    const J = resolverFrente(p);
    if (e.uno) { const l = J.lados[1], b = resolverFrente(e.a).lados[1]; l.e = b.e; l.m = b.m; }
    const mano = (e.ma ? J.lados.filter((_, i) => !(e.uno && i)).map(l => e.ma(J, l)).join('') : '');
    s += (e.at ? e.at(J, t) : '') + (soloEquipo ? mano : cuerpoFrente(J, e.mus, p).replace('@M@', '') + mano) + (e.de && !soloEquipo ? e.de(J, t) : '');
  } else {
    const J = resolver(p);
    s += e.at ? e.at(J, t) : '';
    if (soloEquipo) s += (e.ma ? e.ma(J) : '');
    else s += cuerpoLado(J, e.mus, p.n).replace('@A2@', e.m2 ? e.m2(J) : '').replace('@M@', e.ma ? e.ma(J) : '');
    s += e.de ? e.de(J, t) : '';
  }
  if (flecha) s += flechas(e, flecha === 'vuelta');
  return `<svg viewBox="0 -14 240 206" role="img" aria-label="${titulo}">${s}</svg>`;
}
export const VISTA = { s: 'Vista de lado', f: 'Vista de frente', a: 'Vista desde arriba' };
export const vistaDe = id => VISTA[ESCENAS[id]?.v || 's'];

// --- Imágenes de equipo ---
const manc = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${mancL([0, 0], 0)}</g>`;
const EQUIPO_DIB = {
  mancuernas: () => lin([30, 70], [30, 183], 6) + lin([210, 70], [210, 183], 6) + [92, 150].map(y => lin([26, y], [214, y + 0], 5) + [58, 120, 182].map((x, i) => manc(x, y - 14, 1.5 + i * .25 + (y > 100 ? .35 : 0))).join('')).join(''),
  banco_plano: () => banco(40, 200, 128),
  banco_ajustable: a => bancoInc(132, 140, a ?? 45, 92, 46),
  barra: () => lin([14, 110], [226, 110], 5, V('hierro2')) + [38, 48].map(x => rec(x, 74, 8, 72, V('disco'), 2)).join('') + [184, 194].map(x => rec(x, 74, 8, 72, V('disco'), 2)).join('') + rec(58, 104, 5, 12, V('hierro')) + rec(177, 104, 5, 12, V('hierro')),
  barra_ez: () => `<path d="M14 110H78L92 98L106 114L120 104L134 114L148 98L162 110H226" fill="none" stroke="${V('hierro2')}" stroke-width="5" stroke-linejoin="round"/>` + rec(40, 82, 9, 56, V('disco'), 2) + rec(191, 82, 9, 56, V('disco'), 2),
  jaula: () => lin([60, 16], [60, 183], 7) + lin([180, 16], [180, 183], 7) + lin([60, 16], [180, 16], 6) + lin([44, 183], [80, 183], 6) + lin([160, 183], [196, 183], 6) + lin([20, 78], [220, 78], 5, V('hierro2')) + rec(24, 52, 8, 52, V('disco')) + rec(208, 52, 8, 52, V('disco')) + lin([60, 146], [96, 146], 5) + lin([180, 146], [144, 146], 5),
  polea: () => torre(70, .3, 28) + lin([70, 14], [160, 14], 5) + poleaR([156, 20]) + cable([156, 24], [156, 74]) + lin([136, 76], [176, 76], 5, V('hierro')) + poleaR([96, 174]) + cable([98, 170], [128, 132]) + lin([122, 124], [136, 136], 5, V('hierro')),
  bandas: () => [0, 1, 2, 3].map(i => `<rect x="${[20, 66, 116, 174][i]}" y="44" width="${30 + i * 4}" height="118" rx="${15 + i}" fill="none" stroke="${V('ban')}" stroke-width="${4 + i * 4}"/>`).join(''),
  mat: () => rec(24, 160, 158, 12, V('mat'), 6) + cir([182, 140], 32, V('mat')) + [24, 16, 8].map(r => cir([182, 140], r, 'none', `stroke="${V('suelo')}" stroke-width="3"`)).join(''),
  peso_corporal: () => dibujar('flexiones', { t: .1 }).replace(/<\/?svg[^>]*>/g, ''),
  accesorio_neutro: () => cable([120, 20], [120, 70]) + `<path d="M120 70L88 140H152Z" fill="none" stroke="${V('hierro')}" stroke-width="8" stroke-linejoin="round"/>`,
};
const EQ_DE = { polea_doble: 'cruce_polea', maq_jalon: 'jalon', maq_press_pecho: 'press_maquina', maq_press_hombro: 'press_hombro_maquina', maq_extension: 'extension_rodilla', maq_curl: 'curl_sentado', prensa: 'prensa', smith: 'sentadilla_smith', pec_deck: 'pec_deck', remo_maq: 'remo_maquina', remo_polea_baja: 'remo_polea', barra_dominadas: 'dominadas', paralelas: 'fondos' };
/** Imagen de una máquina o equipo. `angulo` se usa en bancos ajustables; `conf` en la estación de isquiotibiales. */
export function dibujarEquipo(id, { angulo, conf, titulo = '' } = {}) {
  let x = EQ_DE[id];
  if (id === 'maq_curl' && conf) x = { sentado: 'curl_sentado', acostado: 'curl_acostado', de_pie: 'curl_de_pie' }[conf] || x;
  if (x) return dibujar(x, { soloEquipo: true, titulo });
  const f = EQUIPO_DIB[id]; if (!f) return '';
  return `<svg viewBox="0 -14 240 206" role="img" aria-label="${titulo}">${suelo()}${f(angulo)}</svg>`;
}
