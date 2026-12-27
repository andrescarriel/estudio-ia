// Modelo de datos: sesiones, series, historial, estadísticas y archivo JSON de respaldo.
import { CFG, VERSION_ESQUEMA, VERSION_APP, NIVELES } from './config.js';
import { ejercicio, EJERCICIOS } from './catalogo.js';
import { uid, clave, orden, mismaCarga } from './cargas.js';
import { cargaPrincipal } from './motor.js';

const p2 = n => String(n).padStart(2, '0');
export const diaLocal = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const zona = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return null; } };
export const trabajoDe = x => (x.series || []).filter(s => s.tipo === 'trabajo');

export function perfilNuevo(d) {
  return { id: uid('perfil'), alias: '', edad: null, sexo: null, nivel: 'intermedio', meses: null, constancia: null, dias: 3, peso: null, estatura: null, objetivo: 'masa', gymId: null, copiaNube: false,
    preferencias: { gustan: [], evitar: [], equipo: null }, restricciones: { zonas: [], movimientos: [], ejercicios: [], nota: '' }, antecedentes: {}, ajustes: {}, personalizados: [], creado: Date.now(), updatedAt: Date.now(), ...d };
}
export const esAdulto = p => p?.edad !== null && p?.edad !== undefined && p.edad >= CFG.edadMinima;

export function sesionNueva({ perfil, gym, prop, minutos, energia, zonasHoy, fuera, ahora = Date.now(), libre = false }) {
  const plan = prop ? { foco: prop.foco, n: prop.n, minutos, energia, motivo: prop.motivo || '', estMin: prop.estMin, notas: prop.notas || [], bloques: prop.bloques, items: prop.items } : { foco: 'libre', n: 'Registro libre', minutos: null, energia: energia || null, motivo: '', estMin: null, notas: [], bloques: [], items: [] };
  return { id: uid('sesion'), perfilId: perfil.id, gymId: gym.id, gymNombre: gym.n, dia: diaLocal(ahora), zona: zona(), inicio: ahora, fin: null, pausas: [], activoMin: null, estado: 'abierta', asistencia: null, libre,
    zonasHoy: zonasHoy || [], fuera: fuera || [], plan: JSON.parse(JSON.stringify(plan)), cambios: [], ejercicios: plan.items.map(it => ejSesion(it.ejId, perfil, gym, it)), actual: 0, descanso: null, rev: 0, updatedAt: ahora };
}
export function ejSesion(ejId, perfil, gym, it = {}) {
  const e = ejercicio(ejId, perfil);
  return { id: uid('ej'), ejId, nombre: e?.n || ejId, grupo: it.grupo || e?.grupo, clave: clave(e, gym), rango: it.rango || [8, 12], previstas: it.series || CFG.seriesBase, descanso: it.descanso || CFG.descanso.compuesto, estado: 'pendiente', rechazo: false, motivoOmision: null, ...(it.ritmo && { ritmo: it.ritmo }), ...(it.par && { par: it.par }), series: [] };
}
export const cambio = (s, texto, at = Date.now()) => s.cambios.push({ at, texto });

export const abierto = x => ['pendiente', 'en_curso'].includes(x.estado) && trabajoDe(x).length < x.previstas;
/** El otro ejercicio de la biserie, si todavía le quedan series. */
export const parejaDe = (s, x) => x.par ? s.ejercicios.find(q => q !== x && q.par === x.par && abierto(q)) || null : null;
/** Agrega o corrige una serie por ID. Repetir el mismo ID nunca duplica. */
export function ponerSerie(ses, exId, serie) {
  const x = ses.ejercicios.find(e => e.id === exId); if (!x) return false;
  const i = x.series.findIndex(s => s.id === serie.id);
  if (i >= 0) x.series[i] = { ...x.series[i], ...serie }; else x.series.push(serie);
  x.estado = trabajoDe(x).length >= x.previstas ? 'realizada' : 'en_curso';
  return i < 0;
}
export function quitarSerie(ses, exId, serieId) { const x = ses.ejercicios.find(e => e.id === exId); if (!x) return; x.series = x.series.filter(s => s.id !== serieId); x.estado = !x.series.length ? 'pendiente' : trabajoDe(x).length >= x.previstas ? 'realizada' : 'en_curso'; }

export function minActivos(s, ahora = Date.now()) { const fin = s.fin || ahora, p = (s.pausas || []).reduce((a, q) => a + ((q.fin || fin) - q.ini), 0); return Math.max(0, Math.round((fin - s.inicio - p) / 60000)); }
/** Cierra la sesión sin rellenar huecos: lo no hecho queda omitido o sin registrar. */
export function cerrarSesion(s, ahora = Date.now()) {
  const p = s.pausas.at(-1); if (p && !p.fin) p.fin = ahora;
  s.fin = ahora; s.descanso = null; s.activoMin = minActivos(s, ahora);
  recalcularEstado(s); return s;
}
export function recalcularEstado(s) {
  for (const x of s.ejercicios) if (x.estado !== 'omitida') x.estado = !x.series.length ? 'sin_registrar' : trabajoDe(x).length >= x.previstas ? 'realizada' : 'parcial';
  const n = s.ejercicios.reduce((a, x) => a + x.series.length, 0);
  const recorte = s.ejercicios.some(x => x.estado !== 'realizada');
  s.estado = !n ? 'sin_registros' : recorte ? 'parcial' : 'completa';
}
export const asistio = s => s.ejercicios.some(x => x.series.length) || s.asistencia === true;
export const TXT_ESTADO = { abierta: 'En curso', pausada: 'En pausa', completa: 'Completa', parcial: 'Parcial', sin_registros: 'Sin registros' };
export const TXT_EJ = { pendiente: 'Pendiente', en_curso: 'En curso', realizada: 'Realizada', parcial: 'Incompleta', omitida: 'Omitida', sin_registrar: 'Sin registrar' };

// ---------- Historial ----------
/** Exposiciones comparables (misma clave), de la más antigua a la más reciente. */
export function exposiciones(sesiones, k, sinSesion) {
  const r = [];
  for (const s of [...sesiones].sort((a, b) => a.inicio - b.inicio)) {
    if (s.id === sinSesion) continue;
    for (const x of s.ejercicios) if (x.clave === k && trabajoDe(x).length) r.push({ at: s.inicio, dia: s.dia, sesionId: s.id, series: x.series, previstas: x.previstas, ritmo: x.ritmo || null });
  }
  return r;
}
/** Último registro del mismo ejercicio en otra máquina, lugar o unidad. Sirve de punto de partida; nunca se mezcla con los récords. */
export function referenciaOtro(sesiones, ejId, k, sinSesion) {
  for (const s of [...sesiones].sort((a, b) => b.inicio - a.inicio)) for (const x of s.id === sinSesion ? [] : s.ejercicios) {
    if (x.ejId !== ejId || x.clave === k || !trabajoDe(x).length) continue;
    const carga = cargaPrincipal(x.series), r = trabajoDe(x).filter(q => mismaCarga(q.carga, carga)).map(q => q.reps), libre = ['par', 'una', 'barra'].includes(carga?.k);
    if (carga && r.length) return { carga, reps: Math.min(...r), at: s.inicio, dia: s.dia, lugar: s.gymNombre, libre };
  }
  return null;
}
/** Mayor número de días seguidos sin entrenar nada, desde una fecha hasta hoy. Distingue una pausa de un ejercicio que solo dejó de tocar. */
export function mayorHueco(sesiones, desde, ahora, sinSesion) {
  const t = [desde, ...sesiones.filter(s => s.id !== sinSesion && s.inicio > desde && s.inicio < ahora && s.ejercicios.some(x => trabajoDe(x).length)).map(s => s.inicio).sort((a, b) => a - b), ahora];
  return Math.floor(Math.max(...t.slice(1).map((x, i) => x - t[i])) / 864e5);
}
/** Récords separados: mayor carga y más repeticiones con la carga actual. Solo series de trabajo. */
export function records(expos) {
  const t = expos.flatMap(x => trabajoDe({ series: x.series }).map(s => ({ ...s, dia: x.dia }))).filter(s => s.carga && s.reps >= 1);
  if (!t.length) return null;
  const c = t.reduce((a, s) => orden(s.carga) > orden(a.carga) || (orden(s.carga) === orden(a.carga) && s.reps > a.reps) ? s : a);
  const base = cargaPrincipal(expos.at(-1).series), r = t.filter(s => mismaCarga(s.carga, base)).reduce((a, s) => !a || s.reps > a.reps ? s : a, null);
  return { carga: c, reps: r };
}
/** Primera, última y mejor referencia con la misma carga o con las mismas repeticiones. */
export function comparar(expos, modo, valor) {
  const t = expos.flatMap(x => trabajoDe({ series: x.series }).map(s => ({ ...s, dia: x.dia }))).filter(s => modo === 'carga' ? mismaCarga(s.carga, valor) : s.reps === valor);
  if (!t.length) return null;
  const mejor = t.reduce((a, s) => modo === 'carga' ? (s.reps > a.reps ? s : a) : (orden(s.carga) > orden(a.carga) ? s : a));
  return { primera: t[0], ultima: t.at(-1), mejor, n: t.length };
}
export function resumenAsistencia(sesiones, desde, hasta) {
  const s = sesiones.filter(x => x.dia >= desde && x.dia <= hasta && !['abierta', 'pausada'].includes(x.estado) || (x.dia >= desde && x.dia <= hasta && asistio(x)));
  return { sesiones: s.filter(asistio).length, dias: new Set(s.filter(asistio).map(x => x.dia)).size, completas: s.filter(x => x.estado === 'completa').length, parciales: s.filter(x => x.estado === 'parcial').length, vacias: s.filter(x => !asistio(x)).length };
}

// ---------- Respaldo ----------
export const APP = 'entrenador-hipertrofia';
export function exportar({ perfil, gimnasios, sesiones, borrador, ahora = Date.now() }) {
  const usados = new Set([perfil.gymId, ...sesiones.map(s => s.gymId)]);
  return { app: APP, esquema: VERSION_ESQUEMA, version: VERSION_APP, exportado: new Date(ahora).toISOString(), aviso: 'Contiene datos personales legibles. Guárdalo en un lugar privado.', perfil: { ...perfil, copiaNube: undefined },
    gimnasios: gimnasios.filter(g => usados.has(g.id)), sesiones: [...sesiones].sort((a, b) => a.inicio - b.inicio), borrador: borrador || null };
}
export const nombreArchivo = (perfil, t = Date.now()) => `progreso-${perfil.id.slice(-6)}-${diaLocal(t)}.json`;

const ID = /^[\w-]{1,80}$/, esObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const enRango = (v, a, b) => v === null || v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b);
const UNI = ['kg', 'lb', 'nivel'], KS = ['par', 'una', 'barra', 'placa', 'discos', 'bw', 'banda', 'otra'];
const cargaOk = c => c === null || c === undefined || (esObj(c) && KS.includes(c.k) && UNI.includes(c.u) && enRango(c.v, 0, 1500) && enRango(c.ix, 0, 200));
/** Valida un respaldo. Devuelve { ok, error, datos }. Nunca modifica el historial. */
export function validar(txt) {
  const mal = error => ({ ok: false, error });
  if (typeof txt !== 'string' || !txt.trim()) return mal('El archivo está vacío.');
  if (txt.length > 25e6) return mal('El archivo es demasiado grande (más de 25 MB).');
  let d; try { d = JSON.parse(txt); } catch { return mal('El archivo está dañado o no es JSON. Tu historial no cambió.'); }
  if (!esObj(d) || d.app !== APP) return mal('Este archivo no es un respaldo del entrenador.');
  if (typeof d.esquema !== 'number' || d.esquema > VERSION_ESQUEMA) return mal(`El archivo usa una versión más nueva (${d.esquema}). Actualiza la app antes de importarlo.`);
  if (!esObj(d.perfil) || !ID.test(d.perfil.id || '') || typeof d.perfil.alias !== 'string') return mal('Falta el perfil o su identificador.');
  if (!enRango(d.perfil.edad, 5, 120) || (d.perfil.nivel && !NIVELES[d.perfil.nivel])) return mal('El perfil tiene datos fuera de rango.');
  if (!Array.isArray(d.gimnasios) || !Array.isArray(d.sesiones) || d.sesiones.length > 20000) return mal('Falta la lista de sesiones o de gimnasios.');
  for (const g of d.gimnasios) { if (!esObj(g) || !ID.test(g.id || '') || !esObj(g.eq)) return mal('Un gimnasio tiene un formato inválido.'); for (const c of Object.values(g.eq)) if (c?.tabla && (!UNI.includes(c.tabla.unidad) || !Array.isArray(c.tabla.pos))) return mal(`El gimnasio «${String(g.n).slice(0, 30)}» tiene una tabla de cargas inválida.`); }
  const vistos = new Set(), series = new Set();
  for (const [i, s] of d.sesiones.entries()) {
    const n = `Sesión ${i + 1}`;
    if (!esObj(s) || !ID.test(s.id || '')) return mal(`${n}: falta su identificador.`);
    if (vistos.has(s.id)) return mal(`${n}: su identificador está repetido.`); vistos.add(s.id);
    if (s.perfilId !== d.perfil.id) return mal(`${n}: pertenece a otro perfil.`);
    if (!/^\d{4}-\d\d-\d\d$/.test(s.dia || '') || !enRango(s.inicio, 9e11, 5e12) || s.inicio == null || !Array.isArray(s.ejercicios) || !TXT_ESTADO[s.estado]) return mal(`${n}: fecha, estado o ejercicios inválidos.`);
    for (const x of s.ejercicios) {
      if (!esObj(x) || !ID.test(x.id || '') || typeof x.ejId !== 'string' || !Array.isArray(x.series) || !Array.isArray(x.rango)) return mal(`${n}: un ejercicio tiene formato inválido.`);
      for (const q of x.series) {
        if (!esObj(q) || !ID.test(q.id || '') || series.has(q.id)) return mal(`${n}: hay una serie sin identificador o repetida.`); series.add(q.id);
        if (!enRango(q.reps, 0, 300) || !enRango(q.margen, 0, 10) || !cargaOk(q.carga) || !cargaOk(q.propuesta)) return mal(`${n}: una serie tiene carga, unidad o repeticiones fuera de rango.`);
      }
    }
  }
  const p = perfilNuevo({}); d.perfil = { ...p, ...d.perfil, preferencias: { ...p.preferencias, ...d.perfil.preferencias }, restricciones: { ...p.restricciones, ...d.perfil.restricciones }, copiaNube: false };
  for (const s of d.sesiones) { s.pausas ||= []; s.cambios ||= []; s.plan ||= { bloques: [], items: [], notas: [] }; s.fuera ||= []; s.zonasHoy ||= []; }
  return { ok: true, datos: d };
}
const huella = o => JSON.stringify(o, (k, v) => ['updatedAt', 'rev', 'copiaNube'].includes(k) ? undefined : esObj(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
export const iguales = (a, b) => huella(a) === huella(b);
/** Compara el archivo con lo guardado, sin escribir nada. */
export function previsualizar(d, act) {
  const loc = new Map(act.sesiones.map(s => [s.id, s])), g = new Map(act.gimnasios.map(x => [x.id, x]));
  const r = { nuevas: [], iguales: [], conflictos: [], gymConflictos: [], perfilExiste: !!act.perfil, perfilDistinto: !!act.perfil && !iguales(act.perfil, d.perfil), soloAqui: 0, ajenos: [] };
  for (const s of d.sesiones) { const l = loc.get(s.id); if (!l) r.nuevas.push(s.id); else if (l.perfilId !== d.perfil.id) r.ajenos.push(s.id); else (iguales(l, s) ? r.iguales : r.conflictos).push(s.id); }
  for (const x of d.gimnasios) if (g.has(x.id) && !iguales(g.get(x.id), x)) r.gymConflictos.push(x.id);
  const ids = new Set(d.sesiones.map(s => s.id)); r.soloAqui = act.sesiones.filter(s => s.perfilId === d.perfil.id && !ids.has(s.id)).length;
  return r;
}
/** modo: 'fusionar' | 'restaurar'. enConflicto: 'aqui' | 'archivo'. Devuelve qué guardar y qué borrar. */
export function resolverImportacion(d, act, modo, enConflicto = 'aqui') {
  const pv = previsualizar(d, act), arch = modo === 'restaurar' || enConflicto === 'archivo', conf = new Set([...pv.conflictos]), nuevas = new Set(pv.nuevas);
  if (pv.ajenos.length) throw new Error('El archivo usa identificadores que ya pertenecen a otro perfil. No se importó nada.');
  const gy = new Set(act.gimnasios.map(g => g.id)), ids = new Set(d.sesiones.map(s => s.id));
  return { perfil: !act.perfil || arch ? { ...d.perfil, copiaNube: act.perfil?.copiaNube || false } : null, sesiones: d.sesiones.filter(s => nuevas.has(s.id) || (arch && conf.has(s.id))),
    gimnasios: d.gimnasios.filter(g => !gy.has(g.id) || (arch && pv.gymConflictos.includes(g.id))), borrar: modo === 'restaurar' ? act.sesiones.filter(s => s.perfilId === d.perfil.id && !ids.has(s.id)).map(s => s.id) : [], borrador: !act.perfil || modo === 'restaurar' ? d.borrador || null : undefined, resumen: pv };
}
export const totalEjercicios = EJERCICIOS.length;
