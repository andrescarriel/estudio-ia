// Lectura local de etiquetas (Tesseract dentro del navegador). La foto nunca sale del dispositivo.
/** Interpreta palabras reconocidas: [{t, conf, x, y, w, h}] -> filas ordenadas con estado por campo. */
export function interpretar(palabras) {
  palabras = palabras.map(p => ({ ...p, t: p.t.replace(/^(\d+(?:[.,]\d)?)[1lI|][bB6]\.?$/, '$1lb') })); // «10lb» suele leerse «101b»
  const txt = palabras.map(p => p.t).join(' ').toLowerCase(), unidad = /\blbs?\b|\dlbs?\b/.test(txt) ? 'lb' : /\bkgs?\b|\dkgs?\b/.test(txt) ? 'kg' : null;
  const n = palabras.map(p => { const m = p.t.replace(/[Oo]/g, '0').replace(/[lI|](?=\d)/g, '1').match(/^\D{0,2}(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:kgs?|lbs?)?\D?$/i); return m ? { ...p, v: Number(m[1].replace(',', '.')) } : null; }).filter(x => x && x.v >= 0 && x.v <= 500);
  if (!n.length) return { unidad, filas: [], columnas: 0, estado: 'sin' };
  // agrupa en columnas por posición horizontal
  const ancho = Math.max(...n.map(p => p.w)) * 1.3 || 40, cols = [];
  for (const p of [...n].sort((a, b) => a.x - b.x)) { const c = cols.find(q => Math.abs(q.x - (p.x + p.w / 2)) < ancho); if (c) { c.p.push(p); c.x = c.p.reduce((a, r) => a + r.x + r.w / 2, 0) / c.p.length; } else cols.push({ x: p.x + p.w / 2, p: [p] }); }
  const col = cols.reduce((a, b) => b.p.length > a.p.length ? b : a), f = col.p.sort((a, b) => a.y - b.y);
  // un hueco vertical grande = etiqueta que no se pudo leer
  const pasos = f.slice(1).map((p, i) => p.y - f[i].y).filter(x => x > 0).sort((a, b) => a - b), med = pasos[Math.floor(pasos.length / 2)] || 0, filas = [];
  f.forEach((p, i) => {
    if (i && med) { const falta = Math.round((p.y - f[i - 1].y) / med) - 1; for (let k = 0; k < Math.min(falta, 5); k++) filas.push({ v: null, estado: 'Sin identificar' }); }
    filas.push({ v: p.v, estado: p.conf >= 80 ? 'Leído' : 'Dudoso' });
  });
  const vs = filas.map(x => x.v).filter(x => x !== null), sube = vs.filter((v, i) => i && v > vs[i - 1]).length, baja = vs.filter((v, i) => i && v < vs[i - 1]).length;
  if (baja > sube) filas.reverse();
  // sin orden ascendente no es una columna de placas: mejor decir que no se leyó
  const pasosV = vs.slice(1).map((v, i) => Math.abs(v - vs[i])), monot = Math.max(sube, baja) / Math.max(1, vs.length - 1), prom = f.reduce((a, p) => a + p.conf, 0) / f.length;
  if ((vs.length > 2 && monot < .7) || (vs.length <= 2 && prom < 60)) return { unidad: null, filas: [], columnas: 0, estado: 'sin' };
  // valores en progresión regular se respaldan entre sí aunque el lector dude de cada uno
  const paso = [...pasosV].sort((a, b) => a - b)[Math.floor(pasosV.length / 2)];
  const reg = k => { const z = filas.slice(k, k + 3); return k >= 0 && z.length === 3 && z.every(q => q.v !== null) && [1, 2].every(n => Math.abs(Math.abs(z[n].v - z[n - 1].v) - paso) < .01); };
  if (vs.length > 3) filas.forEach((r, i) => { if (r.v !== null && [i - 2, i - 1, i].some(reg)) r.estado = 'Leído'; });
  let u = -Infinity; for (const r of filas) if (r.v !== null) { if (r.v <= u) r.estado = 'Dudoso'; u = Math.max(u, r.v); }
  // 1..n consecutivos son numeración de posiciones, no kilos
  const w = filas.map(x => x.v), consecutivos = w.length > 2 && w.every((v, i) => v === null || v === i + 1);
  return { unidad, filas, columnas: cols.length, soloNumeracion: consecutivos && !unidad, estado: 'ok' };
}
let trabajador = null;
const guion = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar el lector')); document.head.append(s); });
export async function lector(aviso) {
  if (trabajador) return trabajador;
  const u = f => new URL('ocr/' + f, document.baseURI).href;
  aviso('Cargando el lector (solo la primera vez)…');
  if (!globalThis.Tesseract) await guion(u('tesseract.min.js'));
  const r = await fetch(u('eng.json')); if (!r.ok) throw new Error('lector no disponible aquí');
  const bin = Uint8Array.from(atob((await r.json()).datos), c => c.charCodeAt(0));
  const w = await Tesseract.createWorker([{ code: 'eng', data: bin }], 1, { workerPath: u('worker.min.js'), corePath: u('tesseract-core-simd-lstm.wasm.js'), cacheMethod: 'none', gzip: false });
  await w.setParameters({ tessedit_char_whitelist: '0123456789.,kglbKGLB', tessedit_pageseg_mode: '6' });
  return trabajador = w;
}
/** Aísla los caracteres por contraste local y arma renglones negros sobre blanco. Devuelve el lienzo y de dónde salió cada renglón. */
export function preparar(origen, claro) {
  const k = Math.min(4, 1300 / Math.max(origen.width, origen.height)), W = Math.round(origen.width * k), H = Math.round(origen.height * k), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(origen, 0, 0, W, H);
  const a = x.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H), I = new Float64Array((W + 1) * (H + 1)), m = new Uint8Array(W * H), r = Math.round(Math.min(W, H) / 22);
  for (let i = 0; i < g.length; i++) g[i] = (a[i * 4] * 77 + a[i * 4 + 1] * 150 + a[i * 4 + 2] * 29) >> 8;
  for (let v = 0; v < 2; v++) { const o = g.slice(); for (let y = 1; y < H - 1; y++) for (let q = 1, i = y * W + 1; q < W - 1; q++, i++) g[i] = (o[i - W - 1] + o[i - W] + o[i - W + 1] + o[i - 1] + o[i] + o[i + 1] + o[i + W - 1] + o[i + W] + o[i + W + 1]) / 9; } // quita grano
  const D = new Int16Array(W * H), his = new Uint32Array(256);
  for (let y = 0; y < H; y++) for (let q = 0, f = 0; q < W; q++) { f += g[y * W + q]; I[(y + 1) * (W + 1) + q + 1] = I[y * (W + 1) + q + 1] + f; }
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1), x0 = Math.max(0, q - r), x1 = Math.min(W, q + r + 1), med = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((y1 - y0) * (x1 - x0)), d = claro ? g[y * W + q] - med : med - g[y * W + q]; D[y * W + q] = d; if (d > 0) his[Math.min(255, d | 0)]++; }
  let u99 = 255; for (let s = 0; u99 > 0 && (s += his[u99]) < W * H * .012;) u99--; const um = Math.max(22, u99 * .45); for (let i = 0; i < m.length; i++) if (D[i] > um) m[i] = 1;
  // componentes conectados
  const et = new Int32Array(W * H), comp = [], pila = [];
  for (let i = 0; i < m.length; i++) if (m[i] && !et[i]) { const id = comp.length + 1, o = { id, x0: W, x1: 0, y0: H, y1: 0, n: 0 }; et[i] = id; pila.push(i); while (pila.length) { const p = pila.pop(), px = p % W, py = (p - px) / W; o.n++; if (px < o.x0) o.x0 = px; if (px > o.x1) o.x1 = px; if (py < o.y0) o.y0 = py; if (py > o.y1) o.y1 = py; for (const q of [px ? p - 1 : -1, px < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < m.length && m[q] && !et[q]) { et[q] = id; pila.push(q); } } o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; comp.push(o); }
  const letra = comp.filter(o => o.h >= 14 && o.h < H * .16 && o.w <= o.h * 1.5 && o.w >= o.h * .12 && o.n / (o.w * o.h) > .15 && o.x0 > 1 && o.x1 < W - 2).sort((p, q) => p.x0 - q.x0), ren = [];
  for (const o of letra) { const f = ren.find(l => { const u = l.at(-1), v = Math.min(u.y1, o.y1) - Math.max(u.y0, o.y0), alt = Math.max(u.h, o.h); return v > Math.min(u.h, o.h) * .6 && alt / Math.min(u.h, o.h) < 1.8 && o.x0 - u.x1 < alt * 1.1; }); if (f) f.push(o); else ren.push([o]); }
  const todas = ren.map(l => { const x0 = l[0].x0, x1 = Math.max(...l.map(o => o.x1)), y0 = Math.min(...l.map(o => o.y0)), y1 = Math.max(...l.map(o => o.y1)), h = y1 - y0 + 1; return { l: [...l, ...comp.filter(o => o.n >= 4 && o.h < h * .32 && o.w < h * .32 && o.x0 > x0 && o.x1 < x1 && o.y0 > y0 + h * .6 && o.y1 <= y1 + h * .15)], x0, x1, y0, y1: y1 + Math.round(h * .12), h }; }).sort((p, q) => p.y0 - q.y0);
  const peso = todas.flatMap(f => f.l.map(o => [f.h, o.n])).sort((p, q) => p[0] - q[0]); let mitad = peso.reduce((s, p) => s + p[1], 0) / 2, tip = 0; for (const [h, n] of peso) { tip = h; if ((mitad -= n) <= 0) break; }
  const filas = todas.filter(f => f.h > tip * .65 && f.h < tip * 1.5).slice(0, 60);
  const ALT = 48, SEP = 52, L = document.createElement('canvas'); L.width = 80 + Math.max(200, ...filas.map(f => (f.x1 - f.x0 + 1) * ALT / f.h)); L.height = SEP + filas.length * (ALT + SEP); const z = L.getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, L.width, L.height); z.imageSmoothingQuality = 'high';
  filas.forEach((f, i) => { const w = f.x1 - f.x0 + 1, h = f.y1 - f.y0 + 1, t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d'), d = q.createImageData(w, h), ids = new Set(f.l.map(o => o.id)); d.data.fill(255); for (let y = 0; y < h; y++) for (let u = 0; u < w; u++) if (f.y0 + y < H && ids.has(et[(f.y0 + y) * W + f.x0 + u])) { const n = (y * w + u) * 4; d.data[n] = d.data[n + 1] = d.data[n + 2] = 0; } q.putImageData(d, 0, 0); f.e = ALT / f.h; f.Y = SEP + i * (ALT + SEP); z.drawImage(t, 40, f.Y, w * f.e, h * f.e); });
  return { lienzo: L, filas };
}
export async function leerFoto(lienzo, aviso) {
  return Promise.race([leer(lienzo, aviso), new Promise((_, no) => setTimeout(() => no(new Error('El lector tardó demasiado')), 75000))]);
}
async function leer(lienzo, aviso) {
  const w = await lector(aviso); let mejor = null;
  for (const claro of [true, false]) {
    aviso(claro ? 'Leyendo etiquetas…' : 'Probando con texto oscuro…');
    const { lienzo: L, filas } = preparar(lienzo, claro); if (!filas.length) continue;
    const { data } = await w.recognize(L), pal = (data.words || []).flatMap(p => { const b = p.bbox, f = filas.find(q => (b.y0 + b.y1) / 2 > q.Y - 26 && (b.y0 + b.y1) / 2 <= q.Y + 74); return f ? [{ t: p.text, conf: p.confidence, x: f.x0 + (b.x0 - 40) / f.e, y: f.y0, w: (b.x1 - b.x0) / f.e, h: f.h }] : []; });
    const r = interpretar(pal), pts = r.filas.reduce((a, f) => a + (f.estado === 'Leído' ? 3 : f.estado === 'Dudoso' ? 1 : -1), 0); if (!mejor || pts > mejor.pts) mejor = { ...r, pts };
  }
  return mejor;
}
