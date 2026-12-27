// Base de la interfaz: estado, pintado, guardado y utilidades.
import { CFG } from './config.js';
import { abrirAlmacen, guardarSesion, K } from './almacen.js';
import { iniciarNube, encolar, leerNube, nube } from './nube.js';
import { exportar, nombreArchivo } from './datos.js';
import { fmtCarga } from './cargas.js';
import { ejercicio } from './catalogo.js';
import { dibujar, dibujarEquipo } from './figuras.js';

export const S = { al: null, app: {}, perfiles: [], gyms: [], sesiones: [], perfil: null, vista: 'hoy', p: {}, ses: null, bor: null, form: null, prep: null, prop: null, hoja: null, fallo: null, listo: false, ocupado: false, guardada: null };
export const V = {};
export const A = {};
export const HOJAS = {};
export const DESPUES = {};
export const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const enArtefacto = () => !!globalThis.claude?.use;
export const btn = (a, t, o = {}) => `<button type="button" class="${o.c || ''}" data-a="${a}"${o.x !== undefined ? ` data-x="${h(typeof o.x === 'string' ? o.x : JSON.stringify(o.x))}"` : ''}${o.on !== undefined ? ` aria-pressed="${!!o.on}"` : ''}${o.id ? ` id="${o.id}"` : ''}${o.al ? ` aria-label="${h(o.al)}"` : ''}${o.dis ? ' disabled' : ''}>${o.raw ? t : h(t)}</button>`;
export const chips = (a, ops, sel, multi) => `<div class="chips">${ops.map(([v, t]) => btn(a, t, { x: String(v), on: multi ? (sel || []).includes(v) : sel === v })).join('')}</div>`;
export const fig = (id, o = {}) => `<span class="fig">${dibujar(id, { t: .5, titulo: ejercicio(id)?.n || '', ...o })}</span>`;
const ICO_I = '<svg class="ico-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><path d="M12 11v6.2M12 6.6v.6"/></svg>';
/** Todo lo que abre la explicación de un ejercicio lleva el mismo icono: en la imagen y en el botón. */
export const figInfo = id => `<button type="button" class="fig" data-a="tecnica" data-x="${id}" aria-label="Cómo se hace: ${h(ejercicio(id)?.n || '')}">${fig(id)}${ICO_I}</button>`;
const ICO_R = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>';
/** Descanso del ejercicio en curso; abre el selector de ritmo. */
export const btnDescanso = t => `<button type="button" class="info rel" data-a="hoja" data-x="ritmo" aria-label="Descanso ${t}. Cambiar">${ICO_R}${t}</button>`;
export const btnInfo = (id, c = '') => ejercicio(id)?.guia ? `<button type="button" class="info ${c}" data-a="tecnica" data-x="${id}">${ICO_I}Cómo se hace</button>` : '';
export const conInfo = f => `<span class="fig">${f}${ICO_I}</span>`;
export const figEq = (id, o = {}) => `<span class="fig">${dibujarEquipo(id, { titulo: '', ...o })}</span>`;
export const fecha = (dia, o = { day: 'numeric', month: 'short' }) => { const [y, m, d] = dia.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es', o); };
export const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
export const gymDe = id => S.gyms.find(g => g.id === id) || S.gyms.find(g => g.id === S.perfil?.gymId) || S.gyms[0];
export const abierta = () => S.sesiones.find(s => s.estado === 'abierta' || s.estado === 'pausada') || null;
export const terminadas = () => S.sesiones.filter(s => !['abierta', 'pausada'].includes(s.estado));

/** Une series seguidas con la misma carga: «20 kg × 12, 12, 10». */
export const resumeSeries = l => { const r = []; for (const q of l) { const c = fmtCarga(q.carga, true), u = r.at(-1); if (u?.c === c) u.n.push(q.reps); else r.push({ c, n: [q.reps] }); } return r.map(x => `${x.c} × ${x.n.join(', ')}`).join(' · '); };

let tTot;
/** Región fija para lectores de pantalla: avisa sin mover el foco. */
export const decir = t => { let v = document.getElementById('vivo'); if (!v) { document.body.insertAdjacentHTML('beforeend', '<div id="vivo" class="sr" role="status" aria-atomic="true"></div>'); v = document.getElementById('vivo'); } v.textContent = ''; setTimeout(() => { v.textContent = t; }, 60); };
export function aviso(t, accion) { decir(t); S.toast = { t, accion }; clearTimeout(tTot); tTot = setTimeout(() => { S.toast = null; document.querySelector('.toast')?.remove(); }, accion ? 9000 : 4500); document.querySelector('.toast')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="toast"><span>${h(t)}</span>${accion ? btn(accion[0], accion[1]) : ''}</div>`); }
const limpiaAviso = () => { if (S.toast) { S.toast = null; document.querySelector('.toast')?.remove(); } };
let origen = null, tocado = null;
/** Al cerrar una hoja, el foco vuelve al botón que la abrió. Se guarda el botón tocado porque en iPhone no recibe foco. */
export const recordar = () => { if (!S.hoja) origen = tocado; };
const devolver = () => { if (origen) document.querySelector(origen)?.focus({ preventScroll: true }); origen = null; };
export const abrirHoja = (id, p = {}) => { limpiaAviso(); recordar(); S.hoja = { id, p }; pintar(); document.querySelector('.hoja')?.scrollTo(0, 0); };
export const cerrarHoja = () => { limpiaAviso(); S.hoja = null; pintar(); devolver(); };
// ---------- Botón Atrás del teléfono ----------
const PADRE = { propuesta: 'hoy', entreno: 'hoy', ficha: 'ejercicios', sesion: 'progreso', gym: 'perfil', editar: 'perfil', ejercicios: 'hoy', progreso: 'hoy', perfil: 'hoy' };
let marca = false; const hondo = () => !!S.hoja || (S.vista === 'alta' ? S.form?.paso > 0 && S.form.paso < 3 : S.vista !== 'hoy');
const marcarAtras = () => { if (marca || !hondo()) return; try { history.pushState({ eh: 1 }, ''); marca = true; } catch { /* el visor no lo permite */ } };
export function atras() {
  if (S.hoja) return S.hoja.volver && A.hojaVolver ? A.hojaVolver() : cerrarHoja();
  if (S.vista === 'alta') return S.form?.paso > 0 && S.form.paso < 3 ? A.fAtras() : undefined;
  if (S.vista === 'progreso' && S.p.id) return ir('progreso'); if (PADRE[S.vista]) ir(PADRE[S.vista]);
}
export const ir = (vista, p = {}) => { limpiaAviso(); S.vista = vista; S.p = p; S.hoja = null; pintar(); scrollTo(0, 0); };
A.ir = x => { const [v, q] = x.split('|'); ir(v, q ? { id: q } : {}); };
A.cerrar = cerrarHoja; A.volver = () => { const v = S.p.de || 'hoy'; ir(v, S.p.deP || {}); };

const ICO = { hoy: '<path d="M3 12h3m12 0h3M6 7v10M18 7v10M9 9v6M15 9v6M9 12h6"/>', ejercicios: '<circle cx="12" cy="5" r="2.4"/><path d="M12 8v7m0 0-4 6m4-6 4 6M5 11l7-2 7 2"/>', progreso: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>', perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>' };
const NAV = [['hoy', 'Hoy'], ['ejercicios', 'Ejercicios'], ['progreso', 'Progreso'], ['perfil', 'Perfil']];
const RAIZ = { hoy: 'hoy', propuesta: 'hoy', ejercicios: 'ejercicios', ficha: 'ejercicios', progreso: 'progreso', sesion: 'progreso', perfil: 'perfil', gym: 'perfil', editar: 'perfil', alta: 'perfil' };

const secciones = z => [...document.querySelectorAll(`${z} details`)].map((d, i) => [d, i + d.firstElementChild.textContent.slice(0, 9)]);
let antes = {};
export function pintar() {
  const app = document.getElementById('app'); if (!app) return;
  const f = document.activeElement?.id, y = scrollY, hy = document.querySelector('.hoja')?.scrollTop;
  const donde = { main: S.vista + (S.p.id || ''), '.hoja': S.hoja ? S.hoja.id + (S.hoja.p.id || '') : '' }, abiertas = Object.keys(donde).map(z => [z, antes[z] === donde[z] ? new Map(secciones(z).map(([d, k]) => [k, d.open])) : new Map()]); const misma = antes['.hoja'] === donde['.hoja']; antes = donde;
  const sinNav = S.vista === 'entreno' || S.vista === 'alta';
  let cuerpo; try { cuerpo = V[S.vista](); } catch (e) { console.error(e); cuerpo = `<h1>Algo falló al mostrar esta pantalla</h1><p>Tus datos guardados no cambiaron.</p><p class="mut">${h(e.message)}</p><div class="pila">${btn('ir', 'Volver a Hoy', { x: 'hoy', c: 'p' })}${btn('exportar', rotArchivo())}</div>`; }
  const conNube = nube.disponible && S.perfil?.copiaNube && nube.estado !== 'error';
  const temporal = S.al?.temporal && !conNube ? `<div class="aviso r" role="alert"><b>Aquí no se guarda tu progreso.</b> Este navegador bloquea la memoria de la página: si cierras, se pierde. Suele pasar en ventanas privadas o al abrir el enlace dentro de otra app, como WhatsApp o Instagram. Ábrelo en Safari o Chrome normal.<div class="fila" style="margin-top:8px">${S.perfil ? btn('exportar', rotArchivo(), { c: 'p' }) : ''}${btn('recargarApp', 'Probar otra vez')}</div></div>`
    : S.al?.desvio ? `<div class="aviso r" role="alert"><b>Tu historial no respondió al abrir.</b> No se borró. Lo que registres ahora se guarda y se unirá después.<div class="fila" style="margin-top:8px">${btn('recargarApp', 'Volver a cargar', { c: 'p' })}</div></div>` : '';
  const cfg = porGuardar.size ? `<div class="aviso r" role="alert" id="cfg-pendiente"><b>Hay cambios sin guardar.</b> ${S.lleno ? 'El teléfono no tiene espacio para esta página. Libera espacio y toca Reintentar.' : 'Siguen en pantalla. Toca Reintentar antes de cerrar.'}<div class="fila" style="margin-top:8px">${btn('reintentarCfg', 'Reintentar', { c: 'p' })}${S.perfil ? btn('exportar', rotArchivo()) : ''}</div></div>` : '';
  const fallo = S.fallo ? `<div class="aviso r" role="alert" id="pendiente"><b>Pendiente de guardar.</b> Tu dato sigue en pantalla; aún no quedó escrito en el teléfono.<div class="fila" style="margin-top:8px">${btn('reintentar', 'Reintentar')}${btn('rescatar', 'Rescatar JSON')}</div></div>` : '';
  app.innerHTML = `${typeof cuerpo === 'object' ? cuerpo.cab || '' : ''}<main tabindex="-1" class="${sinNav ? 'ses' : ''}">${temporal}${cfg}${fallo}${typeof cuerpo === 'object' ? cuerpo.html : cuerpo}</main>${sinNav ? '' : `<nav aria-label="Principal"><div>${NAV.map(([v, t]) => `<button type="button" data-a="ir" data-x="${v}"${RAIZ[S.vista] === v ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[v]}</svg>${t}</button>`).join('')}</div></nav>`}${S.hoja ? `<div class="velo" data-a="velo"><section class="hoja" tabindex="-1" role="dialog" aria-modal="true" aria-label="${h(S.hoja.t || HOJAS[S.hoja.id].t)}"><div class="cab"><h2>${h(typeof HOJAS[S.hoja.id].t === 'function' ? HOJAS[S.hoja.id].t(S.hoja.p) : HOJAS[S.hoja.id].t)}</h2>${btn('cerrar', 'Cerrar', { c: 'g' })}</div>${HOJAS[S.hoja.id].v(S.hoja.p)}</section></div>` : ''}`;
  document.body.style.overflow = S.hoja ? 'hidden' : '';
  for (const [z, m] of abiertas) if (m.size) secciones(z).forEach(([d, k]) => { if (m.has(k)) d.open = m.get(k); });
  if (f) document.getElementById(f)?.focus({ preventScroll: true });
  scrollTo(0, y); if (hy && misma) document.querySelector('.hoja')?.scrollTo(0, hy);
  for (const n of app.children) if (!n.classList.contains('velo')) n.inert = !!S.hoja;
  if (S.hoja && !misma) document.querySelector('.hoja').focus({ preventScroll: true });
  marcarAtras(); DESPUES[S.vista]?.(); if (S.hoja) HOJAS[S.hoja.id].d?.(S.hoja.p);
}
A.velo = (x, el, ev) => { if (ev.target === el) cerrarHoja(); };

// ---------- Guardado ----------
export async function guardarSes(s = S.ses, extra = []) {
  try { await guardarSesion(S.al, s, extra); S.fallo = null; return true; } catch (e) { console.warn('guardado', e); S.fallo = { s, extra, e: String(e?.message || e) }; return false; }
}
A.reintentar = async () => { if (!S.fallo) return pintar(); const { s, extra } = S.fallo; aviso(await guardarSes(s, extra) ? 'Guardado' : 'Todavía no se pudo guardar'); pintar(); };
A.rescatar = () => abrirHoja('json', { txt: textoExport() });
let tB, colaB = Promise.resolve();
export function guardarBorrador(ya) {
  clearTimeout(tB); if (!S.perfil) return; const f = () => { const b = S.bor, k = K.borrador(S.perfil.id); colaB = colaB.then(() => S.al.guardar(k, b ? { ...b, at: Date.now() } : undefined)).catch(() => {}); };
  if (ya) f(); else tB = setTimeout(f, 200);
}
export async function guardarPerfil(p = S.perfil) { p.updatedAt = Date.now(); await escribir(K.perfil(p.id), p); }
export async function guardarGym(g) { g.updatedAt = Date.now(); if (!S.gyms.includes(g)) S.gyms.push(g); await escribir(K.gym(g.id), g); }
export const guardarApp = () => escribir(K.app, S.app);
const porGuardar = new Map();
async function escribir(k, v) {
  try { await S.al.guardar(k, v); porGuardar.delete(k); return true; }
  catch (e) { porGuardar.set(k, v); console.warn('guardado', e); S.lleno = e?.name === 'QuotaExceededError'; pintar(); return false; }
}
A.reintentarCfg = async () => { for (const [k, v] of [...porGuardar]) await escribir(k, v); aviso(porGuardar.size ? 'Todavía no se pudo guardar' : 'Guardado'); pintar(); };
A.recargarApp = () => location.reload();

// ---------- Exportar ----------
export const textoExport = () => JSON.stringify(exportar({ perfil: S.perfil, gimnasios: S.gyms, sesiones: S.sesiones, borrador: S.bor }));
/** Quien entra al enlace de Claude desde fuera de la cuenta dueña no puede descargar: se ofrece copiar, sin prometer un archivo. */
export const rotArchivo = () => S.sinArchivos ? 'Copiar mi progreso' : 'Guardar mi archivo';
export const ultimoArchivo = () => S.app.archivos?.[S.perfil?.id] || (S.perfiles.length === 1 && S.app.ultimoRespaldo) || 0;
export const marcarArchivo = (id, t) => { S.app.archivos = { ...S.app.archivos, [id]: t }; guardarApp(); };
export const DONDE = 'En iPhone queda en Archivos, carpeta Descargas; en Android, en Descargas. Contiene datos personales legibles.';
HOJAS.json = { t: 'Tu progreso en texto', v: p => `<p>${S.sinArchivos ? 'Este enlace no deja guardar archivos a quien entra desde otra cuenta o sin cuenta. ' : ''}Copia todo y pégalo en una nota privada. Para recuperarlo: «Abrir mi archivo» y pega el texto. Contiene datos personales legibles.</p><textarea id="json-txt" readonly rows="8">${h(p.txt)}</textarea>${btn('copiarJson', 'Copiar todo', { c: 'p an' })}` };
A.copiarJson = async () => { const t = document.getElementById('json-txt'); try { await navigator.clipboard.writeText(t.value); marcarArchivo(S.perfil.id, Date.now()); aviso('Copiado. Pégalo en una nota'); } catch { t.focus(); t.select(); aviso('Mantén presionado el texto y elige Copiar'); } };
A.exportar = async () => {
  if (!S.perfil) return; const txt = textoExport(), nombre = nombreArchivo(S.perfil);
  try {
    if (enArtefacto()) { const d = await Promise.race([globalThis.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 5000))]); if (!d) { S.sinArchivos = true; throw new Error('sin descarga'); } try { await d.save({ filename: nombre, data: txt }); } catch { return aviso('No se guardó el archivo', ['rescatar', 'Copiar texto']); } }
    else if (navigator.standalone && navigator.canShare?.({ files: [new File([txt], nombre, { type: 'application/json' })] })) { try { await navigator.share({ files: [new File([txt], nombre, { type: 'application/json' })] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } } // app en la pantalla de inicio del iPhone
    else { const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    marcarArchivo(S.perfil.id, Date.now()); if (S.hoja?.id === 'archivo') cerrarHoja(); else if (S.vista === 'hoy' || S.vista === 'perfil') pintar(); aviso(`Búscalo en Descargas: ${nombre}`, ['rescatar', 'Ver texto']);
  } catch { abrirHoja('json', { txt }); }
};

// ---------- Arranque ----------
export async function cargarPerfil(id) {
  S.perfil = S.perfiles.find(p => p.id === id) || null; S.ses = null; S.bor = null; S.prop = null; S.prep = null; S.fallo = null; S.guardada = null;
  if (!S.perfil) { S.sesiones = []; return; }
  S.sesiones = (await S.al.todos(K.sesiones(id))).map(x => x[1]).sort((a, b) => a.inicio - b.inicio);
  S.ses = abierta(); const b = await S.al.leer(K.borrador(id)); S.bor = b && S.ses && b.sesionId === S.ses.id ? b : null;
  S.app.perfilActivo = id; nube.activa = !!S.perfil.copiaNube && nube.disponible;
}
export async function recargar() { S.perfiles = (await S.al.todos('perfil:')).map(x => x[1]); S.gyms = (await S.al.todos('gym:')).map(x => x[1]);
  // 1.1: el modo principiante queda apagado salvo que la persona lo active a propósito
  for (const p of S.perfiles) if (p.nivel === 'principiante' && !p.principianteElegido) { p.nivel = 'intermedio'; p.avisoNivel = true; p.updatedAt = Date.now(); try { await S.al.guardar(K.perfil(p.id), p); } catch { /* se reintenta al abrir */ } }
}
export async function arrancar() {
  S.al = await abrirAlmacen(); S.app = (await S.al.leer(K.app)) || { primera: Date.now(), aperturas: 0 };
  S.app.previas = S.app.aperturas; S.app.aperturas++; S.app.ultima = Date.now(); await recargar();
  await cargarPerfil(S.app.perfilActivo || S.perfiles[0]?.id); if (!S.perfil && S.perfiles[0]) await cargarPerfil(S.perfiles[0].id);
  guardarApp(); S.listo = true; S.vista = S.perfil ? (S.ses?.estado === 'abierta' && S.bor ? 'hoy' : 'hoy') : 'alta';
  S.al.alEscribir(ops => { const mias = ops.filter(([k]) => /^gym:/.test(k) || S.perfiles.some(p => p.copiaNube && k.includes(p.id))); if (mias.length) encolar(mias); });
  try { navigator.storage?.persist?.(); } catch { /* opcional */ }
  pintar();
  if (enArtefacto()) globalThis.claude.use('downloads').then(d => { if (!d) { S.sinArchivos = true; if (!S.hoja && ['hoy', 'perfil', 'progreso'].includes(S.vista)) pintar(); } }).catch(() => {});
  // La copia en la cuenta ya no se ofrece: solo sigue para quien la activó antes. Nadie más toca su cuenta.
  if (S.perfiles.some(p => p.copiaNube) && await encenderNube()) await sincronizar();
}
const encenderNube = () => iniciarNube(() => { const n = document.getElementById('est-nube'); if (n) n.textContent = nube.estado; });
/** Trae de la copia privada lo que falte aquí o sea más reciente. */
export async function sincronizar(todo) {
  const activos = S.perfiles.some(p => p.copiaNube); let r; try { if (!activos && S.perfiles.length && !todo) return pintar(); r = await leerNube(); } catch { return; }
  if (!r.length) { nube.activa = !!S.perfil?.copiaNube; return pintar(); }
  const ops = []; for (const [k, v] of r) { const l = await S.al.leer(k); if (!l || (v.updatedAt || v.at || 0) > (l.updatedAt || l.at || 0)) ops.push([k, v]); }
  if (ops.length) { await S.al.lote(ops); const act = S.perfil?.id; await recargar(); if (!S.ses || S.vista !== 'entreno') await cargarPerfil(act || S.perfiles[0]?.id); if (S.vista === 'alta' && S.perfil) S.vista = 'hoy'; }
  nube.activa = !!S.perfil?.copiaNube; pintar();
}
A.recuperarNube = async () => { aviso('Buscando tu copia…'); const n = S.perfiles.length; if (await encenderNube()) await sincronizar(true); if (S.perfiles.length > n) { S.hoja = null; ir('hoy'); aviso('Copia recuperada'); } else aviso('No encontré una copia que falte aquí'); };

export function escuchar() {
  try { marca = !!history.state?.eh; } catch { /* opcional */ } decir('');
  addEventListener('popstate', () => { if (!S.listo) return; marca = false; atras(); marcarAtras(); });
  // Mantener presionado + o − repite el paso
  let tR, nR = 0; const REP = ['reps', 'cargaPaso', 'dCant', 'descItem'], soltar = () => { clearTimeout(tR); };
  document.addEventListener('pointerdown', ev => { const el = ev.target.closest('[data-a]'); nR = 0; soltar(); if (!el || !REP.includes(el.dataset.a)) return; const { a, x } = el.dataset, otra = () => { nR++; A[a](x, el); tR = setTimeout(otra, 130); }; tR = setTimeout(otra, 450); });
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, soltar, true); addEventListener('blur', ev => { if (ev.target === window) soltar(); });
  document.addEventListener('contextmenu', ev => { if (nR) ev.preventDefault(); });
  document.addEventListener('click', ev => {
    if (nR) { nR = 0; return; }
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (!f) return;
    if (el.dataset.a !== 'velo') document.querySelector('.toast')?.contains(el) && document.querySelector('.toast').remove();
    tocado = `[data-a="${CSS.escape(el.dataset.a)}"]${el.dataset.x !== undefined ? `[data-x="${CSS.escape(el.dataset.x)}"]` : ''}`; f(el.dataset.x ?? '', el, ev);
  });
  document.addEventListener('input', ev => { const f = ev.target.dataset?.i; if (f && A[f]) A[f](ev.target.value, ev.target, ev); });
  document.addEventListener('change', ev => { const f = ev.target.dataset?.c; if (f && A[f]) A[f](ev.target.value, ev.target, ev); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.hoja) cerrarHoja(); });
  addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') return guardarBorrador(true);
    if (S.ses && !S.fallo) { const g = await S.al.leer(K.sesion(S.ses.perfilId, S.ses.id)).catch(() => null); if (g && g.rev > S.ses.rev) { Object.assign(S.ses, g); pintar(); } }
  });
  addEventListener('pagehide', () => guardarBorrador(true));
}
export const minutosDefecto = CFG.tiempo;
