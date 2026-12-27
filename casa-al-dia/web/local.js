/* Versión pública: sin cuenta ni servidor. Los datos se quedan en este navegador (localStorage).
   Ofrece a app.js la misma base que usa dentro de Claude. No se carga en el artifact privado. */
if (!window.claude) {
  const PRE = 'casa-al-dia:d:', subs = [];
  let caja = null; try { caja = window.localStorage; caja.setItem(PRE, '1'); caja.removeItem(PRE); } catch (e) { caja = null; }
  const datos = new Map();
  const lee = (k, v) => { try { if (v === null) datos.delete(k); else datos.set(k, JSON.parse(v)); } catch (e) { /* dato ilegible: se deja donde está */ } };
  if (caja) for (let i = 0; i < caja.length; i++) { const k = caja.key(i); if (k.startsWith(PRE)) lee(k.slice(PRE.length), caja.getItem(k)); }
  const consulta = (c, w, o, n) => ({
    where: (f, op, v) => consulta(c, [f, v], o, n), orderBy: f => consulta(c, w, f, n), limit: x => consulta(c, w, o, x),
    onSnapshot(cb) { const s = { c, w, o, n, cb, prev: null }; subs.push(s); queueMicrotask(() => emite(s)); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; }
  });
  function emite(s) {
    let r = [...datos].filter(([k]) => k.startsWith(s.c + '/')).map(([k, v]) => [k.slice(s.c.length + 1), v]);
    if (s.w) r = r.filter(x => x[1][s.w[0]] >= s.w[1]);                  // app.js solo usa «>=»
    r.sort((a, b) => (s.o ? a[1][s.o] - b[1][s.o] : 0) || (a[0] < b[0] ? -1 : 1)); r = r.slice(0, s.n);
    const prev = s.prev || new Map(), sig = new Map(r), doc = (id, v) => ({ id, exists: true, data: () => v });
    const cambios = r.filter(([id, v]) => prev.get(id) !== v).map(([id, v]) => ({ type: prev.has(id) ? 'modified' : 'added', doc: doc(id, v) }));
    for (const [id, v] of prev) if (!sig.has(id)) cambios.push({ type: 'removed', doc: doc(id, v) });
    if (s.prev && !cambios.length) return; s.prev = sig;
    s.cb({ docs: r.map(x => doc(...x)), size: r.length, docChanges: () => cambios, metadata: { fromCache: false } });
  }
  const avisa = k => subs.filter(s => k.startsWith(s.c + '/')).forEach(emite);
  const pone = async (k, v) => {
    const t = v === null ? null : JSON.stringify(v);
    try { t === null ? caja.removeItem(PRE + k) : caja.setItem(PRE + k, t); } catch (e) { throw { code: 'quota_exceeded' }; }
    lee(k, t); avisa(k);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  };
  const db = { doc: k => ({ set: v => pone(k, v), delete: () => pone(k, null) }), collection: c => consulta(c, null, null, Infinity) };
  addEventListener('storage', e => { if (e.key && e.key.startsWith(PRE)) { const k = e.key.slice(PRE.length); lee(k, e.newValue); avisa(k); } });   // otra pestaña
  const bajar = { save: async ({ filename, data }) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: 'saved' }; } };
  window.claude = { local: true, use: async n => n === 'db' ? caja && db : n === 'downloads' ? bajar : null };
}
