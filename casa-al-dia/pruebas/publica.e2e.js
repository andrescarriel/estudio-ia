'use strict';
// La versión pública, tal como sale en docs/casa-al-dia: sin cuenta y con los datos en el navegador.
const http = require('http'), fs = require('fs'), path = require('path'), ok = require('node:assert/strict'), { chromium, devices } = require('playwright');
const DIR = path.join(__dirname, '../../docs/casa-al-dia'), CAP = process.argv[2], T = { html: 'text/html', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, path.basename(q.url === '/' ? 'index.html' : q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] + ';charset=utf-8' }); r.end(fs.readFileSync(f)); });
let n = 0; const errores = [], fuera = new Set();
const caso = async (t, f) => { try { await f(); n++; console.log('ok ' + t); } catch (e) { console.log('FALLA ' + t + ': ' + e.message.slice(0, 500)); process.exitCode = 1; } };
(async () => {
  await new Promise(r => srv.listen(0, r)); const URL = process.env.URL_PUBLICA || 'http://localhost:' + srv.address().port + '/', nav = await chromium.launch();
  const casa = async () => { const c = await nav.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, timezoneId: 'America/Panama' }); c.setDefaultTimeout(4000); c.on('page', p => { p.on('pageerror', e => errores.push(e.message)); p.on('request', q => { if (/^http/.test(q.url()) && !q.url().startsWith(URL)) fuera.add(new globalThis.URL(q.url()).host); }); }); return c; };
  const entra = async c => { const p = await c.newPage(); await p.goto(URL); return p; }, toca = (p, x) => p.getByRole('button', { name: x }).first().click();
  const registra = async (p, modo, t) => { await toca(p, '+ Registrar'); await toca(p, modo); await p.fill('#texto', t); await toca(p, 'Revisar'); await toca(p, /^Guardar/); await p.getByText(/^Guardad/).waitFor(); };
  const hay = async (p, x, v) => { await p.locator('#barra').getByRole('button', { name: 'Inicio' }).click(); await p.fill('#busca', x); await p.locator('#resultados li', { hasText: v }).first().waitFor(); await p.fill('#busca', ''); };
  const A = await casa(), a = await entra(A);
  await caso('abre sin cuenta, vacía, y dice dónde quedan los datos', async () => { await a.getByText('Empieza por lo que ya tienes').waitFor(); await a.getByText('Tus datos se quedan en este navegador').waitFor(); ok.equal(await a.getByText(/Claude/).count(), 0); if (CAP) await a.screenshot({ path: CAP + '/publica-1.png' }); });
  await caso('registra, suma, gasta, deshace y sigue ahí al recargar', async () => {
    await registra(a, /Esto es lo que tengo/, '2 cloro, 1 muslo de pollo, 2 alas de pollo'); await registra(a, /^Compré/, '1 cloro, 1 pollo muslo'); await hay(a, 'cloro', '3'); await hay(a, 'muslo', '2'); await hay(a, 'alas', '2');
    await a.reload(); await hay(a, 'cloro', '3'); await toca(a, /^Más$/); await toca(a, /^Historial/); await a.locator('li', { hasText: 'Compraste 2' }).getByRole('button').click(); await toca(a, /Sí, deshacer/); await a.getByText('Deshecho.').waitFor(); await a.reload(); await hay(a, 'cloro', '2'); });
  await caso('dos pestañas se enteran una de la otra', async () => { const b = await entra(A); await registra(b, /^Compré/, '4 cloro'); await hay(a, 'cloro', '6'); await b.close(); });
  await caso('lista de compras: anotar y quitar', async () => { await toca(a, 'Comprar'); await a.fill('#anota', '2 bombillos'); await toca(a, 'Anotar'); await a.getByText('Lo anotaste tú').waitFor(); await a.reload(); await toca(a, 'Comprar'); await a.getByText(/bombillos/i).first().waitFor(); });
  await caso('otra persona empieza vacía y no ve nada ajeno', async () => { const B = await casa(), b = await entra(B); await b.getByText('Empieza por lo que ya tienes').waitFor(); ok.equal(await b.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('casa-al-dia:d:')).length), 0); await B.close(); });
  await caso('la copia se descarga y se recupera en otro teléfono', async () => {
    await toca(a, 'Inicio'); await toca(a, /^Más$/); if (CAP) await a.screenshot({ path: CAP + '/publica-2.png', fullPage: true }); await toca(a, /Traer o llevar/); const [d] = await Promise.all([a.waitForEvent('download'), toca(a, 'Descargar todo')]); const f = await d.path(), C = await casa(), c = await entra(C);
    ok.match(d.suggestedFilename(), /^casa-al-dia-.*\.json$/); await toca(c, /^Más$/); await toca(c, /Traer o llevar/); await c.setInputFiles('#copia', { name: 'copia.json', mimeType: 'application/json', buffer: fs.readFileSync(f) }); await toca(c, 'Recuperarlos'); await c.getByText(/Listo:/).waitFor(); await c.reload(); await hay(c, 'cloro', '6'); const saca = x => x.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('casa-al-dia:d:')).sort())); ok.equal(await saca(c), await saca(a)); await C.close(); });
  await caso('sin espacio: no dice «guardado»', async () => { const B = await casa(), b = await entra(B); await b.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('x', 'QuotaExceededError'); }; }); await toca(b, '+ Registrar'); await toca(b, /^Compré/); await b.fill('#texto', '1 miel'); await toca(b, 'Revisar'); await toca(b, /^Guardar/); await b.getByText(/Se llenó el espacio/).waitFor(); await B.close(); });
  await caso('sin almacenamiento: lo explica', async () => { const B = await casa(); await B.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqueado'); } })); const b = await entra(B); await b.getByText('Este navegador no deja guardar datos').waitFor(); await B.close(); });
  await caso('solo pide las letras a Google; ningún dato sale', async () => ok.deepEqual([...fuera].filter(h => !/^fonts\.(googleapis|gstatic)\.com$/.test(h)), []));
  await caso('sin errores de JavaScript', async () => ok.deepEqual(errores, []));
  await nav.close(); srv.close(); console.log('\n' + n + ' casos correctos');
})();
