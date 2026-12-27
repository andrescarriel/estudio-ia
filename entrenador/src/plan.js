// Planificador: elige foco, ejercicios, series y descansos según equipo, tiempo, historial y restricciones.
import { CFG, FOCOS, GRUPOS, SUB_PIERNAS, EQUIPOS } from './config.js';
import { EJERCICIOS, ejercicio } from './catalogo.js';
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
export function volumenSemana(sesiones, ahora, perfil, dias = 7) {
  const v = {}, ult = {};
  for (const s of sesiones) for (const x of s.ejercicios || []) {
    const n = trabajoDe(x).length, e = ejercicio(x.ejId, perfil); if (!n || !e) continue;
    const at = s.inicio, suma = (g, k) => { if (ahora - at <= dias * DIA) v[g] = (v[g] || 0) + n * k; if (k === 1 || k === CFG.factorIndirecto) ult[g] = Math.max(ult[g] || 0, k === 1 ? at : 0); };
    suma(e.grupo, 1); if (e.grupo === 'piernas') suma(e.sub, 1);
    for (const g of new Set(e.sec.map(q => SUB_PIERNAS.includes(q) ? 'piernas' : q))) if (g !== e.grupo) suma(g, CFG.factorIndirecto);
  }
  return { v, ult };
}
/** Bloque que quedó dividido en los últimos 7 días: { grupo, hechos, total, parte } */
export function bloquePendiente(sesiones, ahora) {
  for (const s of [...sesiones].sort((a, b) => b.inicio - a.inicio)) {
    if (ahora - s.inicio > 7 * DIA) break;
    for (const b of s.plan?.bloques || []) {
      if (!b.dividido) continue;
      const hechos = s.ejercicios.filter(x => x.grupo === b.g && trabajoDe(x).length).map(x => x.ejId), previos = b.previos || [];
      const todos = [...new Set([...previos, ...hechos])];
      const posterior = sesiones.some(o => o.inicio > s.inicio && o.ejercicios.some(x => x.grupo === b.g && trabajoDe(x).length));
      if (!posterior && hechos.length && todos.length < b.total) return { g: b.g, hechos: todos, total: b.total, parte: b.parte + 1, at: s.inicio };
    }
  }
  return null;
}
export function factorTiempo(sesiones) {
  const r = sesiones.filter(s => s.estado === 'completa' && s.plan?.estMin && s.activoMin).slice(-5).map(s => s.activoMin / s.plan.estMin);
  return r.length >= 2 ? Math.min(1.3, Math.max(.8, r.reduce((a, b) => a + b, 0) / r.length)) : 1;
}
export function rangoDe(e, perfil) { const r = perfil?.rango; if (Array.isArray(r)) return r; return e.carga === 'bw' ? [6, 12] : e.comp ? (e.nivel >= 2 && e.carga === 'barra' ? CFG.subrangos.compuesto : CFG.subrangos.general) : e.pat === 'curl' || e.pat === 'extension' || e.pat === 'curl_f' ? CFG.subrangos.general : CFG.subrangos.aislado; }
export const descansoDe = e => e.carga === 'barra' && e.comp ? CFG.descanso.barra : e.comp ? CFG.descanso.compuesto : CFG.descanso.aislado;
/** Segundos de un ejercicio: aproximación + ejecución (ambos lados) + descansos ENTRE series. La transición reemplaza al último descanso. */
export function segundosItem(it, e) {
  const T = CFG.tiempo, reps = (it.rango[0] + it.rango[1]) / 2, ej = reps * T.segPorRep * (e.uni ? 2 : 1) + (e.uni ? T.cambioLado : 0);
  const ap = e.comp ? T.seriesAprox * (T.repsAprox * T.segPorRep * (e.uni ? 2 : 1) + T.descansoAprox) : 0;
  return ap + it.series * ej + (it.series - 1) * it.descanso;
}
export function minutos(items, perfil, factor = 1, prep = true) {
  if (!items.length) return 0;
  const T = CFG.tiempo, s = items.reduce((a, it) => a + segundosItem(it, ejercicio(it.ejId, perfil)), 0) + (items.length - 1) * T.transicion;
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
  if (g === 'piernas') for (const s of ['cuadriceps', 'isquios']) if (sel.length < n) toma(e => e.sub === s && e.comp && !cuenta[e.pat]) || toma(e => e.sub === s && !cuenta[e.pat]);
  for (const max of [1, 2, 3]) while (sel.length < n && toma(e => (cuenta[e.pat] || 0) < max));
  return sel.sort((a, b) => b.comp - a.comp || 0);
}
const item = (e, g, perfil) => ({ ejId: e.id, grupo: g, series: CFG.seriesBase, rango: rangoDe(e, perfil), descanso: descansoDe(e) });

/** Recomienda qué entrenar y explica por qué. */
export function sugerirFoco(ctx) {
  const { sesiones, ahora, perfil, minutos: min } = ctx, { v, ult } = volumenSemana(sesiones, ahora, perfil), H = 36e5;
  const libre = g => !ult[g] || ahora - ult[g] >= CFG.horasRecuperacion * H;
  const hay = g => candidatos(g, ctx).length > 0, dia = g => ult[g] ? Math.floor((ahora - ult[g]) / DIA) : null;
  const pend = bloquePendiente(sesiones, ahora);
  if (pend && libre(pend.g) && hay(pend.g)) return { foco: pend.g === 'piernas' ? 'pierna' : pend.g, pendiente: pend, motivo: `Te falta terminar el bloque de ${GRUPOS[pend.g].toLowerCase()}: llevas ${pend.hechos.length} de ${pend.total} ejercicios.` };
  const G = ['espalda', 'pecho', 'piernas', 'hombros', 'biceps', 'triceps'].filter(hay);
  if (!G.length) return { foco: 'completo', motivo: 'Con el equipo y las restricciones de hoy hay pocas opciones; revisa tu gimnasio.' };
  const necesidad = g => (CFG.seriesSemanaObjetivo - Math.min(CFG.seriesSemanaObjetivo, v[g] || 0)) + Math.min(7, ult[g] ? (ahora - ult[g]) / DIA : 7) + (esGrande(g, perfil) ? 4 : 0) - (libre(g) ? 0 : 50) - ((v[g] || 0) >= CFG.seriesSemanaMax ? 30 : 0);
  const orden = G.map(g => ({ g, n: necesidad(g) })).sort((a, b) => b.n - a.n || G.indexOf(a.g) - G.indexOf(b.g)), g = orden[0].g;
  if ((perfil.dias || 3) <= 2 && min >= 45 && ['pecho', 'espalda', 'piernas'].every(x => libre(x) && hay(x))) return { foco: 'completo', motivo: `Entrenas ${perfil.dias} ${perfil.dias === 1 ? 'día' : 'días'} por semana: repartir pecho, espalda y piernas en cada visita les da más frecuencia.` };
  const nombre = GRUPOS[g], d = dia(g), sem = Math.round(v[g] || 0);
  const por = !sesiones.some(s => s.ejercicios?.some(x => trabajoDe(x).length)) ? `Es tu primera sesión: ${nombre.toLowerCase()} permite empezar con movimientos estables.` : d === null ? `Aún no tienes registros de ${nombre.toLowerCase()}.` : `${nombre}: ${d === 0 ? 'entrenado hoy' : `${d} ${d === 1 ? 'día' : 'días'} desde la última vez`} y ${sem} ${sem === 1 ? 'serie' : 'series'} esta semana.`;
  for (const f of { espalda: ['tiron'], pecho: ['empuje'], biceps: ['brazos'], triceps: ['brazos'] }[g] || []) {
    if (FOCOS[f].g.every(x => libre(x) && hay(x))) { const p = proponer({ ...ctx, foco: f }); if (p.cabe && !p.corto) return { foco: f, motivo: por }; }
  }
  return { foco: g === 'piernas' ? 'pierna' : g, motivo: por };
}

/**
 * ctx: { perfil, gym, sesiones, ahora, minutos, foco, fuera:[], zonasHoy:[], energia, modo: 'auto'|'dividir'|'priorizar', prioridad }
 */
export function proponer(ctx) {
  const factor = factorTiempo(ctx.sesiones), F = FOCOS[ctx.foco] || FOCOS.completo, { v } = volumenSemana(ctx.sesiones, ctx.ahora, ctx.perfil);
  const recientes = new Set(); for (const g of F.g) { const s = [...ctx.sesiones].sort((a, b) => b.inicio - a.inicio).find(s => s.ejercicios?.some(x => x.grupo === g && trabajoDe(x).length)); s?.ejercicios.forEach(x => x.grupo === g && trabajoDe(x).length && recientes.add(x.ejId)); }
  const c = { ...ctx, recientes, usados: [] }, pend = bloquePendiente(ctx.sesiones, ctx.ahora);
  const grupos = ctx.modo === 'priorizar' && ctx.prioridad ? [ctx.prioridad] : F.g;
  const bloques = grupos.map(g => {
    const total = minimoBloque(g, ctx.perfil), previos = pend?.g === g ? pend.hechos : [], n = total - previos.length;
    const ej = armarBloque(g, n, c, previos); c.usados.push(...ej.map(e => e.id));
    return { g, total, previos, parte: pend?.g === g ? pend.parte : 1, disponibles: ej.length + previos.length, items: ej.map(e => item(e, g, ctx.perfil)) };
  });
  const tope = Math.floor(ctx.minutos * (1 + CFG.toleranciaTiempo)), dur = its => minutos(its, ctx.perfil, factor), todos = bloques.flatMap(b => b.items), completoMin = dur(todos), cabe = completoMin <= tope && todos.length > 0;
  let usa = bloques.map(b => [...b.items]);
  if (!cabe) {
    usa = bloques.map(() => []); let sigue = true;
    for (let r = 0; sigue; r++) { sigue = false; for (let i = 0; i < bloques.length; i++) { const it = bloques[i].items[r]; if (it && dur([...usa.flat(), it]) <= tope) { usa[i].push(it); sigue = true; } } }
  }
  const items = usa.flat(), notas = [];
  // Series adicionales: solo con experiencia, margen de tiempo, energía y volumen semanal por debajo del objetivo
  const exp = NIV[ctx.perfil.nivel] >= 2;
  if (exp && ctx.energia !== 'baja' && cabe) {
    const max = ctx.perfil.nivel === 'avanzado' && ctx.energia === 'alta' ? CFG.seriesMax : 4;
    for (let k = CFG.seriesBase + 1; k <= max; k++) for (const it of items) if (it.series === k - 1 && (v[it.grupo] || 0) + items.filter(x => x.grupo === it.grupo).reduce((a, x) => a + x.series, 0) < CFG.seriesSemanaMax - 2 && ejercicio(it.ejId).comp) { it.series = k; if (dur(items) > ctx.minutos) { it.series = k - 1; break; } it.extra = `${k} series: tienes experiencia, tiempo y ${Math.round(v[it.grupo] || 0)} series de ${GRUPOS[it.grupo].toLowerCase()} esta semana.`; }
  }
  const B = bloques.map((b, i) => { const n = usa[i].length + b.previos.length; return { g: b.g, total: b.total, previos: b.previos, parte: b.parte, n, dividido: n < b.total, corto: b.disponibles < b.total, hay: b.disponibles }; });
  for (const b of B) if (b.corto) notas.push(`${GRUPOS[b.g]}: con el equipo y las restricciones de hoy hay ${b.hay} de ${b.total} ejercicios distintos.`);
  if (ctx.energia === 'baja') notas.push('Energía baja: 3 series por ejercicio, más margen y sin subir cargas.');
  const min1 = todos.length ? Math.min(...todos.map(i => dur([i]))) : null;
  const opciones = [];
  if (!cabe && todos.length) {
    if (items.length) opciones.push({ id: 'dividir', t: 'Dividir el bloque', d: B.filter(b => b.n).map(b => `${GRUPOS[b.g]} · parte ${b.parte} · ${b.n} de ${b.total}`).join(' / ') });
    if (grupos.length > 1) for (const b of bloques) { const m = dur(b.items); if (b.items.length) opciones.push({ id: 'priorizar', g: b.g, t: `Priorizar ${GRUPOS[b.g].toLowerCase()}`, d: m <= tope ? `Bloque completo en ${m} min` : `Tampoco cabe entero (${m} min)`, cabe: m <= tope }); }
    opciones.push({ id: 'ampliar', min: Math.ceil(completoMin / 5) * 5, t: 'Ampliar el tiempo', d: `Todo completo en ${completoMin} min` });
  }
  return { foco: ctx.foco, n: F.n, minutos: ctx.minutos, energia: ctx.energia, items, bloques: B, estMin: dur(items), completoMin, cabe, corto: B.some(b => b.corto), minimo: items.length ? null : min1, opciones, notas, requiereAceptar: !cabe && ctx.modo !== 'dividir' && items.length > 0 };
}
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
  for (const it of pend) { const m = segundosItem(it, ejercicio(it.ejId, perfil)) / 60 * factor + (quedan.length || enCurso ? CFG.tiempo.transicion / 60 : 0); if (usado + m <= min + 1) { usado += m; quedan.push(it); } else fuera.push(it); }
  return { quedan, fuera, min: Math.round(usado) };
}
export const nombreEquipo = id => EQUIPOS[id]?.n || ({ conf: 'otra configuración', angulo: 'otra inclinación' }[id] || id);
