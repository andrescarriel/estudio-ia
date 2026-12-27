// Persistencia local: IndexedDB -> localStorage -> memoria. Solo se confirma cuando la escritura terminó.
const DB = 'entrenador-hipertrofia', T = 'datos', PRE = 'eh:';
const abrirIDB = () => new Promise((ok, no) => {
  let r; const t = setTimeout(() => no(new Error('tiempo')), 4000);
  try { r = indexedDB.open(DB, 1); } catch (e) { clearTimeout(t); return no(e); }
  r.onupgradeneeded = () => r.result.createObjectStore(T); r.onsuccess = () => { clearTimeout(t); r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => { clearTimeout(t); no(r.error); }; r.onblocked = () => no(new Error('bloqueada'));
});
const motorIDB = db => {
  const tx = (modo, f) => new Promise((ok, no) => { let t, v; try { t = db.transaction(T, modo, { durability: 'strict' }); v = f(t.objectStore(T)); } catch (e) { return no(e); } t.oncomplete = () => ok(v?.result ?? v?._r); t.onerror = () => no(t.error || new Error('escritura')); t.onabort = () => no(t.error || new Error('escritura interrumpida')); });
  return { tipo: 'indexeddb', leer: k => tx('readonly', s => s.get(k)), lote: ops => tx('readwrite', s => { for (const [k, v] of ops) v === undefined ? s.delete(k) : s.put(v, k); }),
    todos: async p => { const out = []; await tx('readonly', s => { const r = s.openCursor(IDBKeyRange.bound(p, p + '\uffff')); r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } }; }); return out; } };
};
const motorLS = ls => ({ tipo: 'localstorage', leer: async k => { const v = ls.getItem(PRE + k); return v === null ? undefined : JSON.parse(v); },
  lote: async ops => { const antes = ops.map(([k]) => [k, ls.getItem(PRE + k)]); try { for (const [k, v] of ops) v === undefined ? ls.removeItem(PRE + k) : ls.setItem(PRE + k, JSON.stringify(v)); } catch (e) { for (const [k, v] of antes) try { v === null ? ls.removeItem(PRE + k) : ls.setItem(PRE + k, v); } catch { /* se informa abajo */ } throw e; } },
  todos: async p => Object.keys(ls).filter(k => k.startsWith(PRE + p)).sort().map(k => [k.slice(PRE.length), JSON.parse(ls.getItem(k))]) });
export const motorMemoria = (m = new Map()) => ({ tipo: 'memoria', leer: async k => structuredClone(m.get(k)), lote: async ops => { for (const [k, v] of ops) v === undefined ? m.delete(k) : m.set(k, structuredClone(v)); }, todos: async p => [...m].filter(([k]) => k.startsWith(p)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, structuredClone(v)]) });

export async function abrirAlmacen(forzado) {
  let m = forzado || null;
  const sirve = async x => { const v = Date.now(); await x.lote([['prueba', { v }]]); const ok = (await x.leer('prueba'))?.v === v; await x.lote([['prueba', undefined]]); return ok; };
  if (!m) try { const x = motorIDB(await abrirIDB()); if (await sirve(x)) m = x; } catch { /* siguiente opción */ }
  if (!m) try { const x = motorLS(globalThis.localStorage); if (await sirve(x)) m = x; } catch { /* siguiente opción */ }
  if (!m) m = motorMemoria();
  let cola = Promise.resolve(); const oyentes = [];
  const lote = ops => { const f = JSON.parse(JSON.stringify(ops.map(([k, v]) => [k, v === undefined ? null : { v }]))).map(([k, o]) => [k, o ? o.v : undefined]); const p = cola.then(() => m.lote(f)); cola = p.catch(() => {}); return p.then(() => oyentes.forEach(o => o(f))); };
  return { tipo: m.tipo, temporal: m.tipo === 'memoria', leer: k => m.leer(k), todos: p => m.todos(p), lote, guardar: (k, v) => lote([[k, v]]), borrar: k => lote([[k, undefined]]), alEscribir: f => oyentes.push(f) };
}
export const K = { app: 'meta:app', perfil: id => `perfil:${id}`, gym: id => `gym:${id}`, sesion: (p, id) => `sesion:${p}:${id}`, sesiones: p => `sesion:${p}:`, borrador: p => `borrador:${p}`, respaldo: (p, t) => `respaldo:${p}:${t}` };

/** Guarda una sesión uniendo series por ID si otra pestaña escribió antes: nunca pierde ni duplica. */
export async function guardarSesion(al, s, extra = []) {
  const k = K.sesion(s.perfilId, s.id), g = await al.leer(k);
  if (g && g.rev > s.rev) for (const x of g.ejercicios) { const y = s.ejercicios.find(e => e.id === x.id); if (!y) s.ejercicios.push(x); else for (const q of x.series) if (!y.series.some(z => z.id === q.id) && !(s.quitadas || []).includes(q.id)) y.series.push(q); }
  const n = { ...s, rev: Math.max(s.rev, g?.rev || 0) + 1, updatedAt: Date.now() };
  await al.lote([[k, n], ...extra]); s.rev = n.rev; s.updatedAt = n.updatedAt;
}
