// Planificador: elige foco, ejercicios, series y descansos según equipo, tiempo, historial y restricciones.
import { CFG, FOCOS, GRUPOS, GRUPOS_SEMANA, SUB_PIERNAS, EQUIPOS } from './config.js';
import { EJERCICIOS, ejercicio } from './catalogo.js';
import { clave } from './cargas.js';
const DIA = 864e5;
const NIV = { principiante: 1, regreso: 1, intermedio: 2, avanzado: 3 };
export const esGrande = (g, perfil) => (perfil?.gruposGrandes || CFG.gruposGrandes).includes(g);
export const minimoBloque = (g, perfil) => esGrande(g, perfil) ? CFG.minEjerciciosGrande : CFG.minEjerciciosPequeno;
const deGrupo = (e, g) => SUB_PIERNAS.includes(g) ? (e.sub === g ? 2 : e.grupo === 'piernas' && e.sec.includes(g) ? 1 : 0) : e.grupo === g ? 2 : 0;

/** Equipos que faltan para un ejercicio. fuera: lista de equipos ocupados o ausentes hoy. */
export function faltantes(e, gym, fuera = []) {
  const ok = id => id === 'peso_corporal' || (gym.eq[id]?.hay && !fuera.includes(id));
  const f = [];
  for (const r of e.eq) { const alt = [r].flat(); if (!alt.some(ok)) f.push(alt[0]); }
  if (e.conf && !f.length) { const c = gym.eq.maq_curl?.conf; if (c && c !== e.conf) f.push('conf'); if (!c && e.conf !== 'sentado') f.push('conf'); }
  if (e.sinCarga && f.length === 1 && f[0] === 'mancuernas') return [];
  if (e.inc > 0 && !f.length) { const a = gym.eq.banco_ajustable?.angulos || []; if (a.length && !a.some(x => Math.abs(x - e.inc) <= 15)) f.push('angulo'); }
  return f;
}
/** Equipo concreto que usará el ejercicio en este gimnasio (para confirmar antes de empezar). */
export const equipoUsado = (e, gym, fuera = []) => e.eq.map(r => [r].flat().find(id => id === 'peso_corporal' || (gym.eq[id]?.hay && !fuera.includes(id))) || [r].flat()[0]);
export function restringido(e, perfil, zonasHoy = []) {
  const r = perfil?.restricciones || {};
  return (r.ejercicios || []).includes(e.id) || (r.movimientos || []).some(m => e.mov.includes(m)) || (r.zonas || []).some(z => e.art.includes(z)) || zonasHoy.some(z => e.art.includes(z));
}
const trabajoDe = x => (x.series || []).filter(s => s.tipo === 'trabajo');
/** Series de la semana por grupo: directas + 0,5 de las indirectas. */
export function volumenSemana(sesiones, ahora, perfil, desde = ahora - 7 * DIA, hasta = Infinity) {
  const v = {}, ult = {};
  for (const s of sesiones) for (const x of s.ejercicios || []) {
    const n = trabajoDe(x).length, e = ejercicio(x.ejId, perfil); if (!n || !e) continue;
    const at = s.inicio, suma = (g, k) => { if (at >= desde && at < hasta) v[g] = (v[g] || 0) + n * k; if (k === 1 || k === CFG.factorIndirecto) ult[g] = Math.max(ult[g] || 0, k === 1 ? at : 0); };
    suma(e.grupo, 1); if (e.grupo === 'piernas') suma(e.sub, 1);
    for (const q of e.sec) if (SUB_PIERNAS.includes(q) && q !== e.sub) suma(q, CFG.factorIndirecto);
    for (const g of new Set(e.sec.map(q => SUB_PIERNAS.includes(q) ? 'piernas' : q))) if (g !== e.grupo) suma(g, CFG.factorIndirecto);
  }
  return { v, ult };
}
/** Lunes a las 0:00 de la semana de una fecha; antes: -1 es la semana anterior. */
export const lunesDe = (t, antes = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7 + antes * 7).getTime(); };
const medianoche = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** Días de calendario entre dos momentos: ayer a las 8 p. m. es «hace 1 día» aunque hayan pasado 11 horas. */
export const diasEntre = (a, b) => Math.round((medianoche(b) - medianoche(a)) / DIA);
/** ¿Vuelve tras una pausa? { dias, hoy } si hoy es el regreso; hoy: false durante la primera semana de vuelta. */
export function vuelta(sesiones, ahora) {
  const t = sesiones.filter(s => s.ejercicios?.some(x => trabajoDe(x).length)).map(s => s.inicio).sort((a, b) => a - b); if (!t.length) return null;
  const u = diasEntre(t.at(-1), ahora); if (u > CFG.diasPausa) return { dias: u, hoy: true };
  for (let i = t.length - 1; i > 0 && ahora - t[i] <= 7 * DIA; i--) { const d = diasEntre(t[i - 1], t[i]); if (d > CFG.diasPausa) return { dias: d, hoy: false }; }
  return null;
}
/** Series de prueba previstas: más cuando todavía no se conoce la carga en esta máquina. */
export function pruebasDe(e, gym, sesiones, perfil) {
  const n = e.comp ? CFG.tiempo.seriesAprox : 0; if (e.carga === 'bw' || e.carga === 'banda' || !gym) return n;
  const k = clave(e, gym); let otra = false;
  for (const s of sesiones || []) for (const x of s.ejercicios || []) if (x.ejId === e.id && trabajoDe(x).length) { if (x.clave === k) return n; otra = true; }
  return otra || perfil?.antecedentes?.[k] ? 2 : e.comp ? CFG.busqueda.previstasComp : CFG.busqueda.previstasAisl;
}
/** Los mismos ejercicios contando una sola aproximación: lo que durarán cuando ya se conozcan los pesos. */
export const sinPruebas = items => items.map(({ ap, ...i }) => i);
const segPruebas = e => CFG.tiempo.repsAprox * CFG.tiempo.segPorRep * (e.uni ? 2 : 1) + CFG.tiempo.descansoAprox;
/** Lo estimado, más las pruebas que se hicieron y no estaban previstas: buscar pesos no significa que la persona vaya lento. */
const estReal = s => s.plan.estMin + s.ejercicios.reduce((a, x) => { const e = ejercicio(x.ejId), it = s.plan.items?.find(i => i.ejId === x.ejId), ap = it?.ap ?? (e?.comp ? 1 : 0); return e ? a + (x.series.filter(q => q.tipo !== 'trabajo').length - ap) * segPruebas(e) / 60 : a; }, 0);
export function factorTiempo(sesiones) {
  const r = sesiones.filter(s => s.estado === 'completa' && s.plan?.estMin && s.activoMin).slice(-5).map(s => s.activoMin / Math.max(5, estReal(s)));
  return r.length >= 2 ? Math.min(1.3, Math.max(.8, r.reduce((a, b) => a + b, 0) / r.length)) : 1;
}
export function rangoDe(e, perfil) { const r = perfil?.rango; if (Array.isArray(r)) return r; return e.carga === 'bw' ? [6, 12] : e.comp ? (e.nivel >= 2 && e.carga === 'barra' ? CFG.subrangos.compuesto : CFG.subrangos.general) : e.pat === 'curl' || e.pat === 'extension' || e.pat === 'curl_f' ? CFG.subrangos.general : CFG.subrangos.aislado; }
/** Descanso entre series: el que la persona ajustó para ese ejercicio o el sugerido. */
export const descansoDe = (e, perfil, ritmo) => { const t = e.carga === 'barra' && e.comp ? 'barra' : e.comp ? 'compuesto' : 'aislado', b = perfil?.descansos?.[e.id] || CFG.descanso[t]; return Math.min(b, CFG.ritmos[ritmo]?.[t] || b); };
/** Segundos de un ejercicio: aproximación + ejecución (ambos lados) + descansos ENTRE series. La transición reemplaza al último descanso. */
export function segundosItem(it, e) {
  const T = CFG.tiempo, reps = (it.rango[0] + it.rango[1]) / 2, ej = reps * T.segPorRep * (e.uni ? 2 : 1) + (e.uni ? T.cambioLado : 0);
  const ap = (it.ap ?? (e.comp ? T.seriesAprox : 0)) * segPruebas(e);
  return ap + it.series * ej + (it.series - 1) * it.descanso;
}
/** Agrupa las biseries: cada unidad tiene uno o dos ejercicios. */
export const unidades = items => items.reduce((a, it) => { const u = it.par && a.find(q => q[0].par === it.par); u ? u.push(it) : a.push([it]); return a; }, []);
const transicionDe = items => CFG.ritmos[items[0]?.ritmo]?.transicion || CFG.tiempo.transicion;
/** Descanso de una unidad. En biserie: un cambio corto por vuelta y un solo descanso al terminar los dos. */
const descansoUnidad = u => { const n = u.map(i => i.series); return u.length > 1 ? Math.min(...n) * CFG.cambioBiserie + (Math.max(...n) - 1) * Math.max(...u.map(i => i.descanso)) : (n[0] - 1) * u[0].descanso; };
const segundosUnidad = (u, perfil) => u.reduce((a, it) => a + segundosItem({ ...it, descanso: 0 }, ejercicio(it.ejId, perfil)), 0) + descansoUnidad(u);
export function minutos(items, perfil, factor = 1, prep = true) {
  if (!items.length) return 0;
  const T = CFG.tiempo, U = unidades(items), s = U.reduce((a, u) => a + segundosUnidad(u, perfil), 0) + (U.length - 1) * transicionDe(items);
  return Math.round((s / 60) * factor + (prep ? (items.length < 3 ? T.preparacionCortaMin : T.preparacionMin) : 0));
}
function puntaje(e, ctx, g) {
  let p = e.pri * 10 + (2 - deGrupo(e, g)) * 40; const n = NIV[ctx.perfil.nivel] || 1;
  if (e.nivel > n) p += e.nivel - n > 1 ? 1000 : 45;
  if (e.carga === 'bw' && n > 1 && e.grupo !== 'abdomen') p += 12;
  if (ctx.recientes?.has(e.id)) p -= 25;
  if ((ctx.perfil.preferencias?.gustan || []).includes(e.id)) p -= 20;
  if ((ctx.perfil.preferencias?.evitar || []).includes(e.id)) p += 500;
  if (ctx.perfil.preferencias?.equipo && e.eq.flat().includes(ctx.perfil.preferencias.equipo)) p -= 8;
  return p;
}
export function candidatos(g, ctx, excluir = []) {
  return EJERCICIOS.filter(e => deGrupo(e, g) && !excluir.includes(e.id) && !faltantes(e, ctx.gym, ctx.fuera).length && !restringido(e, ctx.perfil, ctx.zonasHoy))
    .map(e => ({ e, p: puntaje(e, ctx, g) })).filter(x => x.p < 900).sort((a, b) => a.p - b.p || (a.e.id < b.e.id ? -1 : 1)).map(x => x.e);
}
function armarBloque(g, n, ctx, hechos = []) {
  const c = candidatos(g, ctx, [...hechos, ...(ctx.usados || [])]), sel = [], cuenta = {};
  for (const id of hechos) { const e = ejercicio(id); if (e) cuenta[e.pat] = 1; }
  const toma = f => { const e = c.find(x => !sel.includes(x) && f(x)); if (e) { sel.push(e); cuenta[e.pat] = (cuenta[e.pat] || 0) + 1; } return !!e; };
  if (g === 'piernas') for (const s of ['cuadriceps', 'isquios', 'gluteos']) if (sel.length < n) toma(e => e.sub === s && e.comp && !cuenta[e.pat]) || toma(e => e.sub === s && !cuenta[e.pat]);
  for (const max of [1, 2, 3]) while (sel.length < n && toma(e => (cuenta[e.pat] || 0) < max));
  return sel.sort((a, b) => b.comp - a.comp || 0);
}
/** Un ejercicio de la rutina con su rango y el descanso del ritmo elegido. */
export const itemDe = (e, g, perfil, ritmo, series = CFG.seriesBase) => ({ ejId: e.id, grupo: g, series, rango: rangoDe(e, perfil), descanso: descansoDe(e, perfil, ritmo), ...(CFG.ritmos[ritmo] && { ritmo }) });

const OPUESTOS = [['pecho', 'espalda'], ['hombros', 'espalda'], ['biceps', 'triceps'], ['cuadriceps', 'isquios']];
const LIBRES = ['peso_corporal', 'mancuernas', 'bandas', 'mat', 'banco_plano', 'banco_ajustable', 'accesorio_neutro'];
const zonaDe = e => e.grupo === 'piernas' ? e.sub : e.grupo;
/** Qué tan mala es una pareja: primero músculos opuestos; se evita repetir músculo y ocupar dos máquinas a la vez. */
function costoPar(a, b, gym, fuera) {
  const x = zonaDe(a), y = zonaDe(b), fijo = e => (gym ? equipoUsado(e, gym, fuera) : e.eq.flat()).filter(i => !LIBRES.includes(i)), fa = fijo(a), fb = fijo(b);
  let c = x === y ? 8 : OPUESTOS.some(p => p.includes(x) && p.includes(y)) ? 0 : a.sec.includes(y) || b.sec.includes(x) ? 3 : 1;
  if (a.pat === b.pat) c += 4; if (a.comp && b.comp) c += x === y ? 3 : 1; if (fa.length && fb.length) c += fa.some(i => fb.includes(i)) ? 4 : 3;
  if (a.mov.includes('bisagra') && b.mov.includes('bisagra')) c += 3; return c;
}
/** Une los ejercicios de dos en dos con el menor costo total y deja cada pareja junta. Si sobra uno, va solo. */
export function emparejar(items, perfil, gym, fuera = []) {
  const l = items.map(({ par, ...i }) => i), n = Math.min(l.length, 12), E = l.map(i => ejercicio(i.ejId, perfil)), memo = new Map();
  const mejor = (libres, solo) => {
    if (!libres) return [0, []]; const k = libres * 2 + solo; if (memo.has(k)) return memo.get(k);
    const i = Math.log2(libres & -libres), resto = libres & ~(1 << i); let r = [Infinity, []];
    if (solo) r = mejor(resto, 0);
    for (let j = i + 1; j < n; j++) if (resto >> j & 1) { const q = mejor(resto & ~(1 << j), solo), c = q[0] + costoPar(E[i], E[j], gym, fuera); if (c < r[0]) r = [c, [[i, j], ...q[1]]]; }
    memo.set(k, r); return r;
  };
  const con = {}; mejor((1 << n) - 1, n % 2)[1].forEach(([i, j]) => { con[i] = j; con[j] = -1; });
  return l.flatMap((it, i) => con[i] === -1 ? [] : con[i] === undefined ? [it] : [{ ...it, par: `b${i + 1}` }, { ...l[con[i]], par: `b${i + 1}` }]);
}
/** ¿Alguna biserie repite músculo? Se avisa, porque rinde menos repeticiones. */
export const parRepite = (items, perfil) => unidades(items).some(u => u[1] && zonaDe(ejercicio(u[0].ejId, perfil)) === zonaDe(ejercicio(u[1].ejId, perfil)));

const DIRECTOS = ['pecho', 'espalda', 'pierna', 'hombros', 'biceps', 'triceps', 'pantorrillas', 'abdomen'];
const lista = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;
/**
 * Ordena las rutinas posibles para hoy mirando las próximas sesiones juntas: gana la que deja menos músculos esperando más de 7 días.
 * Un músculo necesita 48 h entre visitas. Es una búsqueda exhaustiva corta (3 o 4 sesiones), sin azar.
 */
function ordenar(todas, { espera, peso, lleno, paso, pasos, extra, hoy, nuevos }) {
  const n = espera.length, atraso = d => .06 * d * d + (d > 7.05 ? 1.5 * (d - 7) ** 2 + 2 : 0), horas = CFG.horasRecuperacion / 24;
  const enteras = L => L.filter(a => !L.some(b => (a.m & b.m) === a.m && a.m !== b.m)), util = [...new Set([...enteras(todas), ...(nuevos ? enteras(todas.filter(hoy)) : [])])].map(e => ({ m: e.m, hoy: hoy(e) })); // solo las que no están contenidas en otra
  const cierre = (w, t) => { let c = 0; for (let g = 0; g < n; g++) c += peso[g] * atraso(t - w[g]); return c; };
  const seguir = (w, k, tope, falta) => {
    const t = k * paso; if (k === pasos) return cierre(w, t); let mejor = Infinity;
    for (const e of util) { let c = 0, ok = e.hoy || !(e.m & falta); // un músculo nuevo todavía necesita tiempo de pruebas
      const q = w.slice(); for (let g = 0; g < n && ok; g++) if (e.m >> g & 1) { if (t - w[g] < horas) ok = false; c += peso[g] * atraso(t - w[g]); q[g] = t; } if (ok && c < Math.min(mejor, tope)) mejor = Math.min(mejor, c + seguir(q, k + 1, mejor - c, falta & ~e.m)); }
    return mejor === Infinity ? cierre(w, t) + 50 : mejor;
  };
  const w0 = espera.map(d => -d), r = [];
  for (const e of todas) { let c = extra(e) + (hoy(e) ? 0 : 1000), ok = true; // si con las pruebas no cabe hoy, solo como último recurso
    const q = w0.slice(); for (let g = 0; g < n; g++) if (e.m >> g & 1) { if (-w0[g] < horas) ok = false; if (lleno[g]) c += 20; c += peso[g] * atraso(-w0[g]); q[g] = 0; } if (ok) r.push({ ...e, n: -(c + seguir(q, 1, Infinity, nuevos & ~e.m)) }); }
  return r.sort((a, b) => b.n - a.n || b.g.length - a.g.length || todas.indexOf(a) - todas.indexOf(b));
}
/**
 * Recomienda qué entrenar y explica por qué. Entre las rutinas que caben completas elige la que atiende a los músculos
 * que más llevan esperando, para que la semana los recorra todos. Devuelve también las demás, ordenadas.
 */
export function sugerirFoco(ctx) {
  const { sesiones, ahora, perfil, minutos: min } = ctx, { v, ult } = volumenSemana(sesiones, ahora, perfil), H = 36e5;
  const libre = g => !ult[g] || ahora - ult[g] >= CFG.horasRecuperacion * H, dia = g => ult[g] ? diasEntre(ult[g], ahora) : null;
  const G = GRUPOS_SEMANA.filter(g => candidatos(g, ctx).length);
  if (!G.length) return { foco: 'completo', motivo: 'Con el equipo y las restricciones de hoy hay pocas opciones; revisa tu gimnasio.' };
  const tope = min * (1 + CFG.toleranciaTiempo), regreso = vuelta(sesiones, ahora);
  // Lo nunca entrenado espera 9 días o los que lleve la persona usando la app
  const inicio = Math.min(ahora, ...sesiones.map(s => s.inicio)), nunca = () => 9 + Math.min(51, (ahora - inicio) / DIA);
  const espera = g => ult[g] ? Math.min(60, (ahora - ult[g]) / DIA) : nunca(), peso = g => esGrande(g, perfil) ? 1.6 : 1, necesidad = g => espera(g) * peso(g);
  const medir = f => { const g = FOCOS[f].g; if (!g.every(x => G.includes(x))) return null; const p = proponer({ ...ctx, foco: f, modo: 'auto', simple: true }); return p.cabe && !p.corto ? { foco: f, g, est: p.estMin, m: g.reduce((a, x) => a | 1 << G.indexOf(x), 0) } : null; };
  const caben = ctx.caben || Object.keys(FOCOS).filter(f => f !== 'completo' && !FOCOS[f].g.some(g => SUB_PIERNAS.includes(g))).map(medir).filter(Boolean);
  const plan = ordenar(caben, { nuevos: G.reduce((a, g, i) => a | (ult[g] ? 0 : 1 << i), 0), espera: G.map(espera), peso: G.map(peso), lleno: G.map(g => (v[g] || 0) >= CFG.seriesSemanaMax), paso: 7 / Math.max(1, perfil.dias || 3), pasos: 4, hoy: e => e.est <= tope * 1.1 || e.g.length === 1, extra: e => Math.max(0, e.est - tope) * .4 + (regreso?.hoy && e.g.length > 2 ? 30 : 0) });
  const nota = g => ` ${GRUPOS[g]} pide ${proponer({ ...ctx, foco: g === 'piernas' ? 'pierna' : g, modo: 'auto', simple: true }).completoMin} min para ir completo y tienes ${min}.`;
  const orden = [...G].sort((a, b) => necesidad(b) - necesidad(a) || G.indexOf(a) - G.indexOf(b)), primera = !sesiones.some(s => s.ejercicios?.some(x => trabajoDe(x).length));
  if ((perfil.dias || 3) <= 2 && ['pecho', 'espalda', 'piernas'].every(x => G.includes(x) && libre(x)) && medir('completo')) { return { foco: 'completo', plan, caben, motivo: `Entrenas ${perfil.dias} ${perfil.dias === 1 ? 'día' : 'días'} por semana: repartir pecho, espalda y piernas en cada visita les da más frecuencia.` }; }
  const e = plan[0] || { foco: DIRECTOS.find(f => FOCOS[f].g[0] === (orden.find(libre) || orden[0])), g: [orden.find(libre) || orden[0]] };
  const g = [...e.g].sort((a, b) => necesidad(b) - necesidad(a))[0], nombre = GRUPOS[g], d = dia(g), sem = Math.round(v[g] || 0), n = FOCOS[e.foco].n;
  const por = primera ? `Es tu primera sesión: ${n.toLowerCase()} permite empezar con movimientos estables.` : d === null ? `Aún no tienes registros de ${nombre.toLowerCase()}.` : `${nombre}: ${d === 0 ? 'entrenado hoy' : `${d} ${d === 1 ? 'día' : 'días'} desde la última vez`} y ${sem} ${sem === 1 ? 'serie' : 'series'} en los últimos 7 días.`;
  const saltado = orden.find(x => libre(x) && esGrande(x, perfil) && necesidad(x) > necesidad(g) && !plan.some(p => p.g.includes(x)));
  return { foco: e.foco, plan, caben, motivo: por + (saltado ? nota(saltado) : ''), base: por };
}
/**
 * Mira hacia adelante con las mismas reglas: qué sigue en la semana y qué músculos esperarían más de 7 días con este tiempo y descanso.
 * También reconoce un hueco mayor al habitual y dice qué se movió.
 */
export function planSemana(ctx, n = 6) {
  const { perfil, sesiones, ahora } = ctx, dias = Math.max(1, perfil.dias || 3), paso = 7 / dias, sig = [], ses = [...sesiones], hechos = {};
  const { ult } = volumenSemana(sesiones, ahora, perfil), G = GRUPOS_SEMANA.filter(g => candidatos(g, ctx).length), previo = Object.fromEntries(G.map(g => [g, ult[g] || ahora - 9 * DIA])), hueco = {};
  let caben = null;
  for (let k = 0; k < Math.max(n, dias * 3); k++) {
    const t = ahora + k * paso * DIA, r = sugerirFoco({ ...ctx, foco: null, sesiones: ses, ahora: t, caben }), s = k === 0 && ctx.foco ? { foco: ctx.foco } : r, p = proponer({ ...ctx, foco: s.foco, sesiones: ses, ahora: t, modo: 'auto', simple: true });
    caben ||= r.caben?.map(c => ({ ...c, est: 0 })); sig.push(s.foco); ses.push({ id: `futura-${k}`, inicio: t, estado: 'completa', plan: {}, ejercicios: p.items.map(i => ({ ejId: i.ejId, grupo: i.grupo, clave: ctx.gym && clave(ejercicio(i.ejId), ctx.gym), series: Array.from({ length: i.series }, () => ({ tipo: 'trabajo' })) })) });
    for (const g of new Set(p.items.map(i => i.grupo))) { if (hechos[g]) hueco[g] = Math.max(hueco[g] || 0, (t - previo[g]) / DIA); hechos[g] = 1; previo[g] = t; }
  }
  const fin = ahora + (Math.max(n, dias * 3) - 1) * paso * DIA; for (const g of G) hueco[g] = Math.max(hueco[g] || 0, (fin - previo[g]) / DIA);
  const ultima = Math.max(0, ...sesiones.filter(s => s.ejercicios?.some(x => trabajoDe(x).length)).map(s => s.inicio)), sin = ultima ? diasEntre(ultima, ahora) : 0;
  return { sig, nunca: G.filter(g => !hechos[g]), esperan: G.filter(g => hueco[g] > 7.6), hueco, sin, movida: sin > Math.max(3, Math.ceil(paso)) && sin <= CFG.diasPausa };
}

/**
 * ctx: { perfil, gym, sesiones, ahora, minutos, foco, fuera:[], zonasHoy:[], energia, modo: 'auto'|'priorizar', prioridad, simple, ritmo: 'normal'|'corto'|'biserie' }
 * La rutina nunca baja del mínimo de ejercicios por grupo por falta de tiempo: se amplía el tiempo, se prioriza un grupo o se cambia de foco.
 */
export function proponer(ctx) {
  const factor = factorTiempo(ctx.sesiones), F = FOCOS[ctx.foco] || FOCOS.completo, { v } = volumenSemana(ctx.sesiones, ctx.ahora, ctx.perfil);
  const recientes = new Set(); for (const g of F.g) { const s = [...ctx.sesiones].sort((a, b) => b.inicio - a.inicio).find(s => s.ejercicios?.some(x => x.grupo === g && trabajoDe(x).length)); s?.ejercicios.forEach(x => x.grupo === g && trabajoDe(x).length && recientes.add(x.ejId)); }
  const c = { ...ctx, recientes, usados: [] }, grupos = ctx.modo === 'priorizar' && ctx.prioridad ? [ctx.prioridad] : F.g;
  const bloques = grupos.map(g => { const total = minimoBloque(g, ctx.perfil), ej = armarBloque(g, total, c); c.usados.push(...ej.map(e => e.id)); return { g, total, items: ej.map(e => itemDe(e, g, ctx.perfil, ctx.ritmo)) }; }), junta = its => ctx.ritmo === 'biserie' ? emparejar(its, ctx.perfil, ctx.gym, ctx.fuera) : its;
  const tope = Math.floor(ctx.minutos * (1 + CFG.toleranciaTiempo)), dur = its => minutos(its, ctx.perfil, factor), items = junta(bloques.flatMap(b => b.items)).map(i => ({ ...i, ap: pruebasDe(ejercicio(i.ejId), ctx.gym, ctx.sesiones, ctx.perfil) })), completoMin = dur(sinPruebas(items)), regreso = vuelta(ctx.sesiones, ctx.ahora), cabe = completoMin <= tope && items.length > 0, notas = [];
  // Series adicionales: solo con experiencia, margen de tiempo, energía y volumen semanal por debajo del objetivo
  const exp = NIV[ctx.perfil.nivel] >= 2;
  // Se decide con el descanso normal: descansar menos ahorra tiempo, no quita series
  const durN = () => minutos(items.map(({ par, ritmo, ...i }) => ({ ...i, descanso: descansoDe(ejercicio(i.ejId), ctx.perfil) })), ctx.perfil, factor);
  if (exp && !regreso && ctx.energia !== 'baja' && cabe && durN() <= tope) {
    const max = ctx.perfil.nivel === 'avanzado' && ctx.energia === 'alta' ? CFG.seriesMax : 4;
    for (let k = CFG.seriesBase + 1; k <= max; k++) for (const it of items) if (it.series === k - 1 && (v[it.grupo] || 0) + items.filter(x => x.grupo === it.grupo).reduce((a, x) => a + x.series, 0) < CFG.seriesSemanaMax - 2 && ejercicio(it.ejId).comp) { it.series = k; if (durN() > ctx.minutos) { it.series = k - 1; break; } it.extra = `${k} series: tienes experiencia, tiempo y ${Math.round(v[it.grupo] || 0)} series de ${GRUPOS[it.grupo].toLowerCase()} esta semana.`; }
  }
  const B = bloques.map(b => ({ g: b.g, total: b.total, previos: [], parte: 1, n: b.items.length, dividido: false, corto: b.items.length < b.total }));
  for (const b of B) if (b.corto) notas.push(`${GRUPOS[b.g]}: con el equipo y las restricciones de hoy solo hay ${b.n} de ${b.total} ejercicios distintos.`);
  if (ctx.energia === 'baja') notas.push('Energía baja: 3 series por ejercicio, más margen y sin subir cargas.');
  if (parRepite(items, ctx.perfil)) notas.push('Alguna biserie repite músculo: es normal que salgan menos repeticiones. Con Torso o Brazos se alternan músculos opuestos.');
  if (regreso) notas.push(regreso.hoy ? `Vuelves después de ${regreso.dias} días: 3 series por ejercicio y cargas algo menores. Hoy no pases de lo que levantabas.` : 'Primera semana de vuelta: 3 series por ejercicio.');
  const estMin = dur(items), pruebasMin = estMin - dur(sinPruebas(items));
  if (pruebasMin >= 3) notas.push(`Incluye unos ${pruebasMin} min para encontrar tus pesos. La próxima vez no hacen falta.`);
  const opciones = [];
  if (!cabe && items.length && !ctx.simple) {
    opciones.push({ id: 'ampliar', min: Math.ceil(completoMin / 5) * 5, t: `Usar ${Math.ceil(completoMin / 5) * 5} min`, d: 'La rutina completa, tal como está abajo' });
    if (grupos.length > 1) for (const b of bloques) { const m = dur(junta(b.items)); if (m <= tope && b.items.length === b.total) opciones.push({ id: 'priorizar', g: b.g, t: `Priorizar ${GRUPOS[b.g].toLowerCase()}`, d: `${b.total} ejercicios completos en ${m} min` }); }
    if (opciones.length === 1) {
      const { ult } = volumenSemana(ctx.sesiones, ctx.ahora, ctx.perfil);
      for (const g of ['hombros', 'biceps', 'triceps', 'pantorrillas', 'abdomen', 'espalda', 'pecho']) { if (opciones.length > 2) break; if (grupos.includes(g) || (ult[g] && ctx.ahora - ult[g] < CFG.horasRecuperacion * 36e5)) continue; const p = proponer({ ...ctx, foco: g, modo: 'auto', simple: true }); if (p.cabe && !p.corto) opciones.push({ id: 'foco', foco: g, t: `Entrenar ${GRUPOS[g].toLowerCase()}`, d: `${p.items.length} ejercicios completos en ${p.estMin} min` }); }
    }
  }
  if (!cabe && items.length && !ctx.simple) for (const [r, t] of [['corto', 'Descansar menos'], ['biserie', 'Hacer biseries']]) if (ctx.ritmo !== r && ctx.ritmo !== 'biserie') { const p = proponer({ ...ctx, ritmo: r, simple: true }); if (p.cabe) opciones.splice(1, 0, { id: 'ritmo', ritmo: r, t, d: `Los mismos ejercicios en ${p.estMin} min` }); }
  return { foco: ctx.foco, n: F.n, minutos: ctx.minutos, energia: ctx.energia, items, bloques: B, estMin, pruebasMin, regreso, completoMin, cabe, corto: B.some(b => b.corto), opciones, notas, requiereAceptar: !cabe && items.length > 0 };
}
/** Minutos de la rutina que son descanso: entre series, tras la aproximación y entre ejercicios. */
export const minutosDescanso = (items, perfil) => Math.round((items.reduce((a, it) => a + (it.ap ?? (ejercicio(it.ejId, perfil)?.comp ? CFG.tiempo.seriesAprox : 0)) * CFG.tiempo.descansoAprox, 0) + unidades(items).reduce((a, u) => a + descansoUnidad(u), 0) + Math.max(0, unidades(items).length - 1) * transicionDe(items)) / 60);
export const tituloBloque = b => `${GRUPOS[b.g]}${b.dividido || b.parte > 1 ? ` · parte ${b.parte}` : ''} · ${b.n} de ${b.total}`;

/** Sustitutos ordenados por parecido. Incluye los que requieren equipo no registrado, marcados. */
export function alternativas(ejId, ctx, excluir = []) {
  const e = ejercicio(ejId, ctx.perfil); if (!e) return [];
  const sim = x => (x.pat === e.pat ? 0 : x.id === e.acc || x.id === e.dif ? 1 : x.sub === e.sub ? 2 + (x.comp === e.comp ? 0 : 1) : 9);
  return EJERCICIOS.filter(x => x.id !== ejId && x.grupo === e.grupo && !excluir.includes(x.id) && !restringido(x, ctx.perfil, ctx.zonasHoy))
    .map(x => ({ e: x, falta: faltantes(x, ctx.gym, ctx.fuera), s: sim(x), p: puntaje(x, ctx, e.grupo) })).filter(x => x.s < 9 && x.p < 900 && !x.falta.includes('conf'))
    .sort((a, b) => (a.falta.length ? 1 : 0) - (b.falta.length ? 1 : 0) || a.s - b.s || a.p - b.p);
}
/** Recorta solo lo pendiente. pend: items sin series; enCurso: { it, faltan } opcional. */
export function recortar(pend, min, perfil, factor = 1, enCurso = null) {
  let usado = 0; const quedan = [], fuera = [];
  if (enCurso) usado += (enCurso.faltan * (segundosItem({ ...enCurso.it, series: 1 }, ejercicio(enCurso.it.ejId, perfil)) + enCurso.it.descanso)) / 60 * factor;
  const entra = u => { const m = segundosUnidad(u, perfil) / 60 * factor + (quedan.length || enCurso ? transicionDe(pend) / 60 : 0); if (usado + m > min + 1) return false; usado += m; quedan.push(...u); return true; };
  for (const u of unidades(pend)) if (!entra(u)) for (const it of u) if (u.length < 2 || !entra([it])) fuera.push(it);
  return { quedan, fuera, min: Math.round(usado) };
}
export const nombreEquipo = id => EQUIPOS[id]?.n || ({ conf: 'otra configuración', angulo: 'otra inclinación' }[id] || id);

/** Busca el cambio más pequeño que resuelve «esperan» (más de una semana) o «nunca» (no cabe completo con este tiempo). */
export function mejorarSemana(ctx, que = 'esperan') {
  for (const o of [...(que === 'nunca' ? [{ ritmo: 'corto' }] : []), { ritmo: 'biserie' }, ...(que === 'nunca' ? [{ minutos: 45, ritmo: ctx.ritmo }, { minutos: 45, ritmo: 'corto' }, { minutos: 45, ritmo: 'biserie' }] : []), { minutos: 60, ritmo: ctx.ritmo }, { minutos: 60, ritmo: 'biserie' }, { minutos: 75, ritmo: 'corto' }, { minutos: 75, ritmo: 'biserie' }]) { if ((o.minutos || ctx.minutos) < ctx.minutos || (o.ritmo === ctx.ritmo && (o.minutos || ctx.minutos) === ctx.minutos)) continue; if (!planSemana({ ...ctx, foco: null, ...o })[que].length) return { minutos: ctx.minutos, ...o }; }
  return null;
}
