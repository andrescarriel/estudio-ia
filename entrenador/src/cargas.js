// Inventario -> escalera de cargas reales. Nunca inventa pesos intermedios ni convierte posiciones en kilos.
import { CFG, TIPICO, EQUIPOS, BANDAS } from './config.js';
export const uid = (p = 'x') => p + '-' + (globalThis.crypto?.randomUUID ? crypto.randomUUID().slice(0, 13).replace('-', '') : Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
export const num = v => { if (v === null || v === undefined || String(v).trim() === '') return null; const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
export const fmtN = v => v === null || v === undefined ? '' : String(Math.round(v * 100) / 100).replace('.', ',');

export function gimnasioNuevo(n = 'Mi gimnasio', plantilla = 'multi') {
  const g = { id: uid('gym'), n, eq: { peso_corporal: { hay: true } }, discos: { unidad: 'kg', lista: [] }, updatedAt: Date.now() };
  const maq = id => { g.eq[id] = { hay: true, maqId: uid('m'), modo: ['smith'].includes(id) ? 'discos' : 'placas', tabla: null, tablas: [] }; if (id === 'maq_curl') g.eq[id].conf = null; };
  const manc = () => { g.eq.mancuernas = { hay: true, confirmadas: false, unidad: 'kg', pesos: [] }; };
  if (plantilla === 'bandas') g.eq.bandas = equipoNuevo('bandas');
  else if (plantilla !== 'vacio') manc();
  if (['bandas', 'multi', 'completo'].includes(plantilla)) g.eq.mat = { hay: true };
  if (plantilla === 'multi' || plantilla === 'completo') ['maq_jalon', 'maq_press_pecho', 'maq_press_hombro', 'maq_extension', 'maq_curl'].forEach(maq);
  if (plantilla === 'completo') {
    ['prensa', 'smith', 'pec_deck', 'remo_maq', 'remo_polea_baja', 'polea', 'polea_doble'].forEach(maq); g.eq.prensa.modo = 'discos';
    g.eq.barra = { hay: true, barras: [] }; g.eq.barra_ez = { hay: true, barras: [] }; g.eq.jaula = { hay: true }; g.eq.banco_plano = { hay: true }; g.eq.banco_ajustable = { hay: true, angulos: [] };
  }
  return g;
}
export const equipoNuevo = (id, meta) => meta?.placas || meta?.discos ? { hay: true, maqId: uid('m'), modo: meta.placas ? 'placas' : 'discos', tabla: null, tablas: [] } : id === 'mancuernas' ? { hay: true, confirmadas: false, unidad: 'kg', pesos: [] } : id.startsWith('barra') && id !== 'barra_dominadas' ? { hay: true, barras: [] } : id === 'banco_ajustable' ? { hay: true, angulos: [] } : id === 'bandas' ? { hay: true, niveles: BANDAS.map((_, i) => i) } : { hay: true };

/** Pone valores típicos solo donde falta el dato y los marca «tipico» hasta que alguien los revise. Devuelve cuántos equipos completó. */
export function rellenarTipico(g, unidad, solo) {
  const usaDiscos = c => c?.hay && (c.modo === 'discos' || c.barras), vacioD = !g.discos.lista.length; let n = 0;
  if (vacioD && unidad && !Object.values(g.eq).some(c => c.barras?.length)) g.discos.unidad = unidad;
  for (const [id, c] of Object.entries(g.eq)) {
    if (!c.hay || (solo && id !== solo)) continue; let puso = false; const u = unidad || g.discos.unidad, D = TIPICO[g.discos.unidad];
    if (id === 'mancuernas') { if (!c.pesos?.length) { c.unidad = u; c.pesos = TIPICO[u].mancuernas.map(p => ({ p, n: 2 })); c.confirmadas = puso = true; } }
    else if (id === 'barra' || id === 'barra_ez') { if (!c.barras?.length) { c.barras = [{ id: uid('b'), p: D[id] }]; puso = true; } }
    else if (id === 'banco_ajustable') { if (!c.angulos?.length) { c.angulos = [...TIPICO.angulos]; puso = true; } }
    else if (c.modo === 'placas' && !c.tabla) { nuevaTabla(c, { unidad: u, pos: serieUniforme(TIPICO.placas[id] || TIPICO.placas.otras, TIPICO[u].placa, TIPICO[u].placa), fuente: 'tipico' }); puso = true; }
    if (id === 'maq_curl' && !c.conf) { c.conf = TIPICO.curl; puso = true; }
    if (vacioD && usaDiscos(c)) { g.discos.lista = D.discos.map(([p, k]) => ({ p, n: k })); g.discos.tipico = true; if (c.modo === 'discos') puso = true; }
    if (puso) { c.tipico = true; n++; }
  }
  return n;
}
/** Cambia de kg a lb (o al revés) solo lo típico que nadie ha revisado. */
export function cambiarUnidadTipica(g, unidad) {
  for (const c of Object.values(g.eq)) if (c.tipico) { if (c.pesos) c.pesos = []; if (c.barras) c.barras = []; if (c.tabla) { (c.tablas ||= []).push(c.tabla); c.tabla = null; } }
  if (g.discos.tipico) g.discos.lista = []; return rellenarTipico(g, unidad);
}
/** Equipos presentes que aún no tienen pesos, placas o inclinaciones. */
export const sinDatos = g => Object.entries(g.eq).filter(([id, c]) => c.hay && EQUIPOS[id] && (id === 'mancuernas' ? !c.pesos?.length : id === 'barra' || id === 'barra_ez' ? !c.barras?.length || !g.discos.lista.length : id === 'banco_ajustable' ? !c.angulos?.length : id === 'bandas' ? !c.niveles?.length : c.modo === 'discos' ? !g.discos.lista.length : c.modo === 'placas' ? !c.tabla || (id === 'maq_curl' && !c.conf) : false)).map(([id]) => id);
export const porRevisar = g => Object.entries(g.eq).filter(([id, c]) => c.hay && c.tipico && EQUIPOS[id]).map(([id]) => id);
/** Crea una versión nueva de tabla; la anterior se conserva para que los registros viejos no cambien. */
export function nuevaTabla(conf, { unidad, pos, fuente }) {
  const v = Math.max(conf.tabla?.v || 0, ...(conf.tablas || []).map(t => t.v || 0)) + 1;
  const limpia = pos.map((p, i) => ({ e: String(p.e ?? i + 1).trim() || String(i + 1), kg: unidad === 'nivel' ? null : num(p.kg) }));
  if (conf.tabla) (conf.tablas ||= []).push(conf.tabla);
  conf.tabla = { v, unidad, pos: limpia, fuente: fuente || 'manual', at: Date.now() };
  return conf.tabla;
}
export const serieUniforme = (n, inicio, inc) => Array.from({ length: n }, (_, i) => ({ e: String(i + 1), kg: Math.round((inicio + i * inc) * 100) / 100 }));
export const posicionesSinKg = n => Array.from({ length: n }, (_, i) => ({ e: String(i + 1), kg: null }));

/** Texto pegado: «1=5, 2=10», «5, 10, 15 kg» o una línea por placa. Devuelve posiciones y unidad detectada. */
export function leerLista(txt) {
  const t = String(txt || '').toLowerCase(), unidad = /\blbs?\b|libra/.test(t) ? 'lb' : /\bkgs?\b|kilo|\dkg/.test(t) ? 'kg' : null;
  const pares = [...t.matchAll(/(?:^|[\n,;|\s])(\d{1,3}[a-z½]?)\s*(?:=|:|→|->|\t)\s*(\?|-|\d{1,3}(?:[.,]\d{1,2})?)/g)];
  if (pares.length) return { unidad, pos: pares.map(m => ({ e: m[1], kg: num(m[2]) })) };
  // coma decimal solo si no hay otro separador que indique lista: «2,5; 5; 7,5»
  const conPunto = /;|\n/.test(t) ? t.replace(/(\d),(\d)/g, '$1.$2') : t;
  const v = [...conPunto.matchAll(/\d{1,3}(?:\.\d{1,2})?/g)].map(m => Number(m[0]));
  return { unidad, pos: v.map((kg, i) => ({ e: String(i + 1), kg })) };
}

function sumasDiscos(lista) {
  const pares = lista.map(d => [d.p, Math.floor(d.n / 2)]).filter(d => d[0] > 0 && d[1] > 0).sort((a, b) => b[0] - a[0]);
  let m = new Map([[0, []]]);
  for (const [p, n] of pares) {
    const s = new Map(m);
    for (const [t, l] of m) for (let i = 1; i <= Math.min(n, 6); i++) { const k = Math.round((t + p * i) * 100) / 100, c = [...l, ...Array(i).fill(p)]; if (!s.has(k) || s.get(k).length > c.length) s.set(k, c); }
    m = s;
  }
  return [...m].sort((a, b) => a[0] - b[0]);
}
export const equipoDe = ej => (ej.eq || []).flat().find(x => /^maq_|prensa|smith|pec_deck|remo_|^polea/.test(x));

/** Devuelve { ops, estado, texto }. estado: ok | sin_confirmar | sin_tabla | bw */
export function opciones(ej, gym) {
  const bw = { k: 'bw', v: 0, u: 'kg' };
  if (ej.carga === 'bw') return { ops: [bw], estado: 'bw' };
  if (ej.carga === 'par' || ej.carga === 'una') {
    const m = gym.eq.mancuernas, min = ej.carga === 'par' ? 2 : 1, base = ej.sinCarga ? [bw] : [];
    if (!m?.hay || !m.confirmadas) return { ops: base, estado: base.length ? 'ok' : 'sin_confirmar', falta: 'mancuernas' };
    const aKg = m.unidad === 'lb' ? .4536 : 1;
    const p = m.pesos.filter(x => x.n >= min && x.p * aKg >= CFG.mancuernaMin - .01 && x.p * aKg <= CFG.mancuernaMax + .01).sort((a, b) => a.p - b.p);
    return { ops: [...base, ...p.map(x => ({ k: ej.carga, v: x.p, u: m.unidad || 'kg' }))], estado: p.length || base.length ? 'ok' : 'sin_confirmar', falta: 'mancuernas' };
  }
  if (ej.carga === 'banda') { const c = gym.eq.bandas, l = c?.hay ? [...(c.niveles || [])].sort((a, b) => a - b) : []; return { ops: l.map(ix => ({ k: 'banda', ix, v: null, u: 'nivel' })), estado: l.length ? 'ok' : 'sin_confirmar', falta: 'bandas' }; }
  if (ej.carga === 'barra') {
    const ids = ej.eq.flat().filter(x => x === 'barra' || x === 'barra_ez'), u = gym.discos?.unidad || 'kg', m = new Map();
    for (const id of ids) if (gym.eq[id]?.hay) for (const b of gym.eq[id].barras || []) for (const [t, l] of sumasDiscos(gym.discos?.lista || [])) { const v = Math.round((b.p + 2 * t) * 100) / 100; if (!m.has(v) || m.get(v).lado.length > l.length) m.set(v, { k: 'barra', v, u, barra: b.p, lado: l }); }
    return { ops: [...m.values()].sort((a, b) => a.v - b.v), estado: m.size ? 'ok' : 'sin_confirmar', falta: ids.find(i => gym.eq[i]?.hay) || 'barra' };
  }
  const id = equipoDe(ej), c = gym.eq[id];
  if (!c) return { ops: [], estado: 'sin_tabla', falta: id };
  if (c.modo === 'discos') { const u = gym.discos?.unidad || 'kg', s = sumasDiscos(gym.discos?.lista || []); return { ops: s.map(([t, l]) => ({ k: 'discos', v: t * 2, u, lado: l })), estado: s.length > 1 ? 'ok' : 'sin_confirmar', falta: 'discos' }; }
  if (!c.tabla?.pos?.length) return { ops: [], estado: 'sin_tabla', falta: id };
  return { ops: c.tabla.pos.map((p, ix) => ({ k: 'placa', ix, pos: p.e, v: p.kg, u: c.tabla.unidad || 'nivel', tv: c.tabla.v, ...(c.tabla.fuente === 'tipico' && { tip: 1 }) })), estado: 'ok' };
}
export const orden = c => !c ? -1 : c.k === 'placa' || c.k === 'banda' ? c.ix : c.k === 'bw' ? 0 : c.v ?? 0;
/** En una máquina, la misma posición es la misma placa aunque después se corrijan sus kilos o su unidad. */
export const mismaCarga = (a, b) => a?.k === 'placa' && b?.k === 'placa' ? a.ix === b.ix : !!a && !!b && orden(a) === orden(b) && (a.k === b.k || a.k === 'bw' || b.k === 'bw') && (a.k === 'bw' || b.k === 'bw' || a.u === b.u);
/** Porcentaje real de salto, o null si no hay kilos conocidos. */
export const salto = (a, b) => a && b && a.k === b.k && a.u === b.u && a.u !== 'nivel' && a.v > 0 && b.v > 0 ? (b.v - a.v) / a.v : null;
export function fmtCarga(c, corto) {
  if (!c) return 'Por calibrar';
  const v = c.v === null || c.v === undefined ? '' : `${fmtN(c.v)} ${c.u}`;
  switch (c.k) {
    case 'bw': return corto ? 'Sin carga' : 'Peso corporal';
    case 'par': return corto ? v : `${v} por mano`;
    case 'una': return corto ? v : `${v} en total`;
    case 'barra': return corto || c.barra == null ? v : `${v} (barra ${fmtN(c.barra)}${c.lado?.length ? ` + ${c.lado.map(fmtN).join(' + ')} por lado` : ' sola'})`;
    case 'discos': return c.v ? (corto || !c.lado ? `${v} en discos` : `${v} en discos (${c.lado.map(fmtN).join(' + ')} por lado)`) : 'Sin discos';
    case 'banda': return `Banda ${BANDAS[c.ix] || ''}`.trim();
    case 'placa': return `Posición ${c.pos}${v && c.u !== 'nivel' && !corto ? ` · ${c.tip ? '≈ ' : ''}${v}` : ''}`;
  }
  return v;
}
/** Identifica qué registros son comparables: ejercicio + tipo de carga + unidad + máquina concreta. */
export function clave(ej, gym) {
  if (ej.carga === 'maq' || ej.carga === 'discos') { const id = equipoDe(ej); return `${ej.id}|${gym?.eq?.[id]?.maqId || id}`; }
  const u = ej.carga === 'barra' ? gym?.discos?.unidad : gym?.eq?.mancuernas?.unidad;
  return `${ej.id}|${ej.carga}|${ej.carga === 'bw' || ej.carga === 'banda' ? '-' : u || 'kg'}`;
}
