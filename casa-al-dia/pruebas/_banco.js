'use strict';
// Navegador, servidor local y base falsa que comparten las pruebas de pantalla.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '../web');
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1).split('?')[0], p = path.join(WEB, path.basename(f)); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] + ';charset=utf-8' }); r.end(fs.readFileSync(p)); });
class Nube { constructor() { this.d = new Map(); this.pags = new Set(); this.escrituras = 0; this.modo = 'bien'; }
  avisa() { const t = JSON.stringify([...this.d]); for (const p of this.pags) p.evaluate(x => window.__llega && window.__llega(x), t).catch(() => {}); } }
function falso({ foto, conDb = true, dicta }) {
  let datos = new Map(), confirmado = false; const subs = [];
  const congela = o => { if (o && typeof o === 'object') { Object.values(o).forEach(congela); Object.freeze(o); } return o; };
  class Q { constructor(c, w = [], o = null, l = Infinity) { Object.assign(this, { c, w, o, l }); }
    where(f, op, v) { return new Q(this.c, [...this.w, [f, op, v]], this.o, this.l); } orderBy(f) { return new Q(this.c, this.w, f, this.l); } limit(n) { return new Q(this.c, this.w, this.o, n); }
    ver() { let r = [...datos].filter(([k]) => k.startsWith(this.c + '/')).map(([k, v]) => ({ id: k.slice(this.c.length + 1), v })); for (const [f, , v] of this.w) r = r.filter(x => x.v[f] >= v); r.sort((a, b) => this.o ? a.v[this.o] - b.v[this.o] || (a.id < b.id ? -1 : 1) : a.id < b.id ? -1 : 1); return r.slice(0, this.l); }
    onSnapshot(cb) { const s = { q: this, cb, prev: new Map() }; subs.push(s); if (confirmado) emite(s); return () => {}; }
    doc(id) { return doc(this.c + '/' + id); } }
  const emite = s => { const r = s.q.ver(), m = new Map(r.map(x => [x.id, JSON.stringify(x.v)])), docs = r.map(x => ({ id: x.id, exists: true, data: () => congela(JSON.parse(JSON.stringify(x.v))) })), ch = [];
    docs.forEach(d => { if (s.prev.get(d.id) !== m.get(d.id)) ch.push({ type: s.prev.has(d.id) ? 'modified' : 'added', doc: d }); }); for (const [id, v] of s.prev) if (!m.has(id)) ch.push({ type: 'removed', doc: { id, data: () => JSON.parse(v) } });
    if (!ch.length && s.ya) return; s.ya = 1; s.prev = m; s.cb({ docs, size: docs.length, empty: !docs.length, docChanges: () => ch, metadata: { fromCache: false, hasPendingWrites: false } }); };
  window.__llega = t => { datos = new Map(JSON.parse(t)); confirmado = true; subs.forEach(emite); };
  const doc = p => ({ path: p, set: async d => { const r = await window.__escribe(p, JSON.stringify(d)); if (r) throw { code: r }; }, delete: async () => { await window.__escribe(p, null); }, get: async () => ({ exists: datos.has(p), data: () => datos.get(p) }) });
  const sample = Object.assign(async () => ({}), { limits: async () => ({ images: { maxCount: 4, mediaTypes: ['image/jpeg', 'image/png'] } }), json: async (p, o) => { window.__pedido = { p, n: (o.images || []).length }; await new Promise(r => setTimeout(r, 60)); if (foto.error) throw { code: foto.error }; return foto; } });
  const D = {}, oido = dicta && { start: async o => { (window.__inicios = window.__inicios || []).push(o || null); if (dicta.error) { D.s && D.s({ state: 'idle', reason: dicta.error }); throw { code: dicta.error }; } D.on = true; D.s({ state: 'listening' }); },
    stop: async () => { if (!D.on) return; D.on = false; for (const t of dicta.alParar || []) D.f({ text: t }); D.s({ state: 'idle', reason: 'stopped' }); }, onPartial: f => { D.p = f; }, onFinal: f => { D.f = f; }, onState: f => { D.s = f; } };
  window.__di = (k, text) => D[k]({ text });
  window.__bajado = [];
  window.claude = { use: async n => n === 'db' ? (conDb ? { doc, collection: c => new Q(c) } : null) : n === 'sample' ? (foto ? sample : null) : n === 'dictation' ? oido || null : n === 'downloads' ? { save: async x => { window.__bajado.push(x); return { status: 'saved' }; } } : null };
}
let nav, base; const errores = [];
async function telefono(nube, o = {}) {
  const ctx = await nav.newContext(Object.assign({}, devices['iPhone 13'], { defaultBrowserType: undefined, colorScheme: o.oscuro ? 'dark' : 'light', timezoneId: o.zona || 'America/Panama' }, o.ctx)), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errores.push(m.text()));
  await p.route(/googleapis|gstatic/, r => o.fuentes ? r.continue() : r.abort());
  await p.exposeFunction('__escribe', async (r, d) => { if (nube.modo === 'cae') return 'unavailable'; if (nube.modo === 'cuelga') return new Promise(() => {}); nube.escrituras++; d === null ? nube.d.delete(r) : nube.d.set(r, JSON.parse(d)); nube.avisa(); return null; });
  await p.addInitScript(falso, { foto: o.foto, conDb: o.conDb, dicta: o.dicta }); await p.goto(base); nube.pags.add(p);
  if (!o.espera) { await p.waitForFunction(() => window.__llega); nube.avisa(); await p.waitForTimeout(80); }
  return p;
}
async function abre() { await new Promise(r => srv.listen(0, r)); base = 'http://localhost:' + srv.address().port + '/'; nav = await chromium.launch(); }
async function cierra() { await nav.close(); srv.close(); }
module.exports = { Nube, telefono, errores, abre, cierra };
