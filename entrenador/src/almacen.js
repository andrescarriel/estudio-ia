// Persistencia local: IndexedDB -> localStorage -> memoria. Solo se confirma cuando la escritura terminó.
const DB = 'entrenador-hipertrofia', T = 'datos', PRE = 'eh:';
const abrirIDB = () => new Promise((ok, no) => {
  let r; const t = setTimeout(() => no(new Error('tiempo')), 4000);
  try { r = indexedDB.open(DB, 1); } catch (e) { clearTimeout(t); return no(e); }
  r.onupgradeneeded = () => r.result.createObjectStore(T); r.onsuccess = () => { clearTimeout(t); r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => { clearTimeout(t); no(r.error); }; r.onblocked = () => no(new Error('bloqueada'));
});
/** El teléfono puede cortar la conexión en segundo plano: se reabre y se repite una vez. Repetir es seguro: cada lote escribe valores completos. */
const motorIDB = primera => {
  let db = primera; const lleno = e => e?.name === 'QuotaExceededError';
  const una = (modo, f) => new Promise((ok, no) => {
    let t, v; try { t = db.transaction(T, modo, { durability: 'strict' }); v = f(t.objectStore(T)); } catch (e) { return no(e); }
    const lento = setTimeout(() => { try { t.abort(); } catch { /* ya terminó */ } no(new Error('tiempo')); }, 8000), fin = g => (...a) => { clearTimeout(lento); g(...a); };
    t.oncomplete = fin(() => ok(v?.result ?? v?._r)); t.onerror = fin(() => no(t.error || new Error('escritura'))); t.onabort = fin(() => no(t.error || new Error('escritura interrumpida')));
  });
  const tx = async (modo, f) => { try { return await una(modo, f); } catch (e) { if (lleno(e)) throw e; try { db.close(); } catch { /* ya cerrada */ } db = await abrirIDB(); return una(modo, f); } };
  return { tipo: 'indexeddb', leer: k => tx('readonly', s => s.get(k)), lote: ops => tx('readwrite', s => { for (const [k, v] of ops) v === undefined ? s.delete(k) : s.put(v, k); }),
    todos: async p => { let out; await tx('readonly', s => { out = []; const r = s.openCursor(IDBKeyRange.bound(p, p + '\uffff')); r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } }; }); return out; } };
};
const motorLS = ls => ({ tipo: 'localstorage', leer: async k => { const v = ls.getItem(PRE + k); return v === null ? undefined : JSON.parse(v); },
  lote: async ops => { const antes = ops.map(([k]) => [k, ls.getItem(PRE + k)]); try { for (const [k, v] of ops) v === undefined ? ls.removeItem(PRE + k) : ls.setItem(PRE + k, JSON.stringify(v)); } catch (e) { for (const [k, v] of antes) try { v === null ? ls.removeItem(PRE + k) : ls.setItem(PRE + k, v); } catch { /* se informa abajo */ } throw e; } },
  todos: async p => Object.keys(ls).filter(k => k.startsWith(PRE + p)).sort().map(k => [k.slice(PRE.length), JSON.parse(ls.getItem(k))]) });
export const motorMemoria = (m = new Map()) => ({ tipo: 'memoria', leer: async k => structuredClone(m.get(k)), lote: async ops => { for (const [k, v] of ops) v === undefined ? m.delete(k) : m.set(k, structuredClone(v)); }, todos: async p => [...m].filter(([k]) => k.startsWith(p)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, structuredClone(v)]) });

const MARCA = 'eh-usa-idb', fechaDe = v => v?.updatedAt || v?.at || 0;
/** Lo guardado en el almacén de reserva pasa al principal: gana lo más reciente y nada se borra hasta que quedó escrito. */
async function unir(ls, m) {
  const r = await ls.todos(''); if (!r.length) return; const ops = [];
  for (const [k, v] of r) { const g = await m.leer(k); if (g === undefined || (k !== 'meta:app' && fechaDe(v) > fechaDe(g))) ops.push([k, v]); }
  if (ops.length) await m.lote(ops); await ls.lote(r.map(([k]) => [k, undefined]));
}
export async function abrirAlmacen(forzado) {
  let m = forzado || null;
  const sirve = async x => { const v = Date.now(); await x.lote([['prueba', { v }]]); const ok = (await x.leer('prueba'))?.v === v; await x.lote([['prueba', undefined]]); return ok; };
  let ls = null, desvio = false; try { const x = motorLS(globalThis.localStorage); if (await sirve(x)) ls = x; } catch { /* no disponible */ }
  for (let i = 0; i < 2 && !m; i++) try { const x = motorIDB(await abrirIDB()); if (await sirve(x)) m = x; } catch { /* segundo intento o siguiente opción */ }
  if (m && ls && !forzado) try { await unir(ls, m); localStorage.setItem(MARCA, '1'); } catch { /* se repite al abrir */ }
  if (!m && ls) { m = ls; try { desvio = localStorage.getItem(MARCA) === '1'; } catch { /* opcional */ } }
  if (!m) m = motorMemoria();
  let cola = Promise.resolve(); const oyentes = [];
  const lote = ops => { const f = JSON.parse(JSON.stringify(ops.map(([k, v]) => [k, v === undefined ? null : { v }]))).map(([k, o]) => [k, o ? o.v : undefined]); const p = cola.then(() => m.lote(f)); cola = p.catch(() => {}); return p.then(() => oyentes.forEach(o => o(f))); };
  return { tipo: m.tipo, temporal: m.tipo === 'memoria', desvio, leer: k => m.leer(k), todos: p => m.todos(p), lote, guardar: (k, v) => lote([[k, v]]), borrar: k => lote([[k, undefined]]), alEscribir: f => oyentes.push(f) };
}
export const K = { app: 'meta:app', perfil: id => `perfil:${id}`, gym: id => `gym:${id}`, sesion: (p, id) => `sesion:${p}:${id}`, sesiones: p => `sesion:${p}:`, borrador: p => `borrador:${p}`, respaldo: (p, t) => `respaldo:${p}:${t}` };

/** Guarda una sesión uniendo series por ID si otra pestaña escribió antes: nunca pierde ni duplica. */
export async function guardarSesion(al, s, extra = []) {
  const k = K.sesion(s.perfilId, s.id), g = await al.leer(k);
  if (g && g.rev > s.rev) for (const x of g.ejercicios) { const y = s.ejercicios.find(e => e.id === x.id); if (!y) s.ejercicios.push(x); else for (const q of x.series) if (!y.series.some(z => z.id === q.id) && !(s.quitadas || []).includes(q.id)) y.series.push(q); }
  const n = { ...s, rev: Math.max(s.rev, g?.rev || 0) + 1, updatedAt: Date.now() };
  await al.lote([[k, n], ...extra]); s.rev = n.rev; s.updatedAt = n.updatedAt;
}
