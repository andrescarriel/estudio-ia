'use strict';
// Una persona simulada hace tareas de la casa. Se cuentan toques, letras, pantallas y preguntas.
// El tiempo es una ESTIMACIÓN: 1.3 s por toque, 0.3 s por letra y 1.5 s por pantalla o pregunta que hay que leer.
const { Nube, telefono, errores, abre, cierra } = require('./_banco.js');
const T = Date.now() - 6 * 864e5, filas = [];
const casaDe = l => { const c = new Nube(); c.d.set('registros/base', { v: 1, t: 'COUNT', at: T, rec: T, src: 'manual', lines: l.map(([name, q, x = {}]) => ({ p: 'p-' + name + (x.brand || ''), q: q * 1000, u: x.u || 'package', al: '', d: { name, u: 'package', ...x } })) }); return c; };
const DESPENSA = [['Arroz', 3, { sv: 500000, su: 'g' }], ['Papel higiénico', 8, { u: 'roll' }], ['Cloro', 2], ['Detergente', 1], ['Leche', 2], ['Huevo', 6], ['Café', 1], ['Pasta de dientes', 1], ['Azúcar', 1], ['Aceite', 1], ['Jabón de baño', 3], ['Atún', 4]];
class Persona {
  constructor(p, c) { Object.assign(this, { p, c, toques: 0, letras: 0, pantallas: 0, preguntas: 0, notas: [] }); }
  async toca(t, o = {}) { const z = o.barra ? this.p.locator('#barra') : this.p, l = typeof t === 'string' && t.startsWith('#') ? this.p.locator(t) : z.getByRole('button', { name: t }); await l.first().click(); this.toques++; if (!o.igual) this.pantallas++; await this.p.waitForTimeout(60); }
  async escribe(sel, t) { if (await this.p.evaluate(s => document.activeElement !== document.querySelector(s), sel)) { await this.p.locator(sel).click(); this.toques++; } await this.p.locator(sel).fill(t); this.letras += t.length; await this.p.waitForTimeout(40); }
  async cuentaPreguntas() { this.preguntas += await this.p.locator('.pide').count(); }
  async dice(re) { return (await this.p.locator('body').innerText()).match(re); }
  async registra(modo, t) { await this.toca('+ Registrar', { barra: true }); await this.toca(modo); await this.escribe('#texto', t); await this.toca('Revisar'); await this.cuentaPreguntas(); }
  async guarda() { await this.toca(/^Guardar /); await this.p.getByText(/^Guardado/).waitFor(); }
  textos() { return this.p.locator('[id^="p"].x, .linea .s, .linea .pide p').allTextContents(); }
  saldos() { const N = require('../web/nucleo.js'), r = new Map(), f = new Map(); for (const [k, v] of this.c.d) { const [a, id] = k.split('/'); (a === 'registros' ? r : f).set(id, v); } return N.calcular(r, f); }
}
async function tarea(nombre, fn, o = {}) {
  const c = o.casa || casaDe(DESPENSA), p = await telefono(c, o), u = new Persona(p, c); let r;
  try { r = await fn(u, p); } catch (e) { r = 'NO PUDO: ' + String(e.message).split('\n')[0]; }
  const s = Math.round(u.toques * 1.3 + u.letras * .3 + (u.pantallas + u.preguntas) * 1.5);
  filas.push([nombre, u.toques, u.letras, u.preguntas, s, r]); await p.context().close();
}
const dupes = (u, w) => u.saldos().lista.filter(x => w.test(x.name.toLowerCase())).map(x => x.name + (x.brand ? ' · ' + x.brand : '') + '=' + (x.stock === null ? '?' : x.stock / 1000)).join(' / ');
(async () => {
  await abre(); const VACIA = () => new Nube(), J = [];
  const t = (...a) => J.push(() => tarea(...a));
  t('Primer día: escribir 8 productos', async u => { await u.toca(/Escribirlo/); await u.escribe('#texto', '3 arroces de 500 g, 8 rollos de papel higiénico, 2 cloro, 1 detergente, 2 leches, 6 huevos, 1 café, 4 atunes'); await u.toca('Revisar'); await u.cuentaPreguntas(); await u.guarda(); return u.saldos().lista.length + ' productos anotados'; }, { casa: VACIA() });
  t('Compra de 6 cosas con los nombres de siempre', async u => { await u.registra(/^Compré/, '2 leches, 12 huevos, 1 cloro, 1 café, 1 azúcar, 1 detergente'); await u.guarda(); return dupes(u, /cloro|leche/); });
  t('La misma compra, con marcas y tamaños', async u => { await u.registra(/^Compré/, '1 cloro Clorox, 1 detergente Ace, 1 café Durán, 2 leches deslactosadas'); while (await u.p.locator('.pide').count()) await u.toca(/^Sí, /, { igual: true }); await u.guarda(); return dupes(u, /cloro|deterg|caf|leche/); });
  t('Segunda vez con esos mismos nombres', async u => { for (let i = 0; i < 2; i++) { if (i) u.toques = u.letras = u.pantallas = u.preguntas = 0; await u.registra(/^Compré/, '1 cloro Clorox, 1 detergente Ace, 1 café Durán, 2 leches deslactosadas'); while (await u.p.locator('.pide').count()) await u.toca(/^Sí, /, { igual: true }); await u.guarda(); } return dupes(u, /cloro/); });
  t('Nombres de factura abreviados o sinónimos', async u => { await u.registra(/^Compré/, '1 PAPEL HIG 12R, 1 blanqueador, 1 papel de baño, 1 CLOR. CLOROX'); return (await u.textos()).join(' | '); });
  t('Se acabó el cloro (desde el buscador)', async u => { await u.escribe('#busca', 'clo'); await u.toca(/^Se acabó/, { igual: true }); await u.toca(/Toca otra vez/, { igual: true }); await u.p.getByText(/se acabó\./).waitFor(); return dupes(u, /cloro/); });
  t('Se acabó una marca pero queda otra', async u => { await u.escribe('#busca', 'clorox'); await u.toca(/^Se acabó/, { igual: true }); await u.toca(/Toca otra vez/, { igual: true }); const m = await u.p.locator('#aviso').innerText(); await u.toca('Comprar', { barra: true }); return m.replace(/\s+/g, ' ') + ' → en Comprar: ' + (await u.p.locator('.tic b').allTextContents()).join(', '); }, { casa: casaDe([['Cloro', 1, { brand: 'Clorox' }], ['Cloro', 3, { brand: 'Magia Blanca' }]]) });
  t('Usé un rollo de papel', async u => { await u.escribe('#busca', 'papel'); await u.toca('Usé uno', { igual: true }); return dupes(u, /papel/); });
  t('¿Tengo cloro? (solo consultar)', async u => { await u.escribe('#busca', 'clo'); return (await u.p.locator('#resultados .prod').first().innerText()).replace(/\s+/g, ' '); });
  t('Corregir: hay 5 atunes, no 4', async u => { await u.escribe('#busca', 'atu'); await u.toca(/^Atún/); await u.toca('Cambiar cantidad', { igual: true }); await u.escribe('#nueva', '5'); await u.toca('Guardar', { igual: true }); await u.p.getByText(/hay 5/).waitFor(); return dupes(u, /at/); });
  t('Boté una leche vencida', async u => { await u.escribe('#busca', 'leche'); await u.toca(/^Leche/); await u.toca('Lo boté o regalé', { igual: true }); await u.toca(/^Lo boté$/, { igual: true }); await u.p.getByText('Anotado.').waitFor(); return dupes(u, /leche/); });
  t('Me equivoqué: deshacer', async u => { await u.escribe('#busca', 'clo'); await u.toca('Usé uno', { igual: true }); u.toques = u.letras = u.pantallas = 0; await u.toca('Deshacer', { igual: true }); await u.p.getByText('Deshecho').waitFor(); return dupes(u, /cloro/); });
  t('Lista: anotar bombillos, comprarlos y registrarlos', async u => { await u.toca('Comprar', { barra: true }); await u.escribe('#anota', '2 bombillos'); await u.toca('Anotar', { igual: true }); await u.p.locator('.tic').first().click(); u.toques++; await u.toca(/Ya compré/); await u.guarda(); return dupes(u, /bombi/); });
  t('Agregar precio y vencimiento a una compra', async u => { await u.registra(/^Compré/, '1 leche $2.10'); await u.toca('Más datos', { igual: true }); await u.escribe('#l0-exp', '2027-01-20'); await u.guarda(); return JSON.stringify([...u.c.d.values()].pop().lines[0]).match(/"exp.*?(?=})/)[0]; });
  t('Foto de la despensa (lectura simulada, 6 cosas)', async u => { await u.toca('+ Registrar', { barra: true }); await u.toca(/Esto es lo que tengo/); const [f] = await Promise.all([u.p.waitForEvent('filechooser'), u.toca(/Foto de/)]); u.toques += 2; await f.setFiles([{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('aaaa') }]); await u.p.locator('#resumen').waitFor(); await u.cuentaPreguntas(); while (await u.p.locator('.pide').count()) await u.toca(/^Sí, /, { igual: true }); await u.guarda(); return dupes(u, /cloro|arroz|papel|leche/); },
    { foto: { schema_version: 1, operation: 'count', items: [{ name: 'Cloro', brand: 'Clorox', quantity: '1', content_value: '946', content_unit: 'ml' }, { name: 'Arroz', quantity: '2', content_value: '500', content_unit: 'g' }, { name: 'Papel higiénico', quantity: '5', quantity_unit: 'roll' }, { name: 'Leche', quantity: '1' }, { name: 'Café', quantity: '1' }, { name: 'Atún', quantity: '3' }] } });
  t('La compra de siempre, tocando en vez de escribir', async u => { await u.toca('+ Registrar', { barra: true }); await u.toca(/^Compré/); for (const x of ['Leche', 'Leche', 'Huevo', 'Cloro', 'Café', 'Azúcar', 'Detergente']) await u.toca(new RegExp('^' + x), { igual: true }); await u.toca('Revisar'); await u.cuentaPreguntas(); await u.guarda(); return dupes(u, /cloro|leche|huevo/); });
  t('Todo en una frase: compré, usé y se acabó', async u => { await u.registra(/^Compré/, 'compré 2 leches, se acabó el cloro, usé 2 huevos'); await u.guarda(); return dupes(u, /cloro|leche|huevo/); });
  t('Llega otra marca de cloro: llevarlas juntas', async u => { await u.registra(/^Compré/, '1 cloro marca Magia Blanca'); await u.toca(/Sí, juntas/, { igual: true }); await u.guarda(); return dupes(u, /cloro/); }, { casa: casaDe([['Cloro', 1, { brand: 'Clorox' }]]) });
  t('Dictar de corrido 6 cosas (lo que escribe el teclado)', async u => { await u.toca('+ Registrar', { barra: true }); await u.toca(/^Compré/); await u.toca('Dictar', { igual: true }); await u.p.fill('#texto', 'dos arroces tres atunes un aceite cuatro leches un cloro y seis huevos'); await u.toca('Revisar'); await u.cuentaPreguntas(); await u.toca(/^Sí, Arroz/, { igual: true }); await u.guarda(); return dupes(u, /cloro|leche|atún|atun/); });
  t('Mi IA: copiar el pedido y pegar una tabla de 6', async u => { await u.toca('+ Registrar', { barra: true }); await u.toca(/^Compré/); await u.toca('Pedírselo a mi IA'); await u.toca('Copiar el pedido', { igual: true }); await u.p.fill('#texto', 'nombre | marca | cantidad | tamaño | precio total\nCloro | | 1 | |\nLeche | | 2 | | 3.20\nHuevo | | 6 | |\nAceite | | 1 | |\nCafé | | 1 | |\nAzúcar | | 1 | |'); await u.toca('Revisar'); await u.cuentaPreguntas(); await u.guarda(); return dupes(u, /cloro|leche|huevo/); });
  // Tropiezos de quien no conoce la app
  t('Tropiezo: en «Compré» escribe «se acabó el cloro»', async u => { await u.registra(/^Compré/, 'se acabó el cloro'); return (await u.p.locator('.nota').allInnerTexts()).concat(await u.textos()).join(' | '); });
  t('Tropiezo: en «Lo que tengo» escribe «compré 2 cloros»', async u => { await u.registra(/Esto es lo que tengo/, 'compré 2 cloros'); return (await u.p.locator('.nota').allInnerTexts()).concat(await u.textos()).join(' | '); });
  t('Tropiezo: escribe «cloro» sin decir cuántos', async u => { await u.registra(/^Compré/, 'cloro'); return (await u.textos()).join(' | ') + ' | botón: ' + await u.p.locator('#guardar').innerText(); });
  t('Tropiezo: «Usé uno» de algo que dice 0', async u => { await u.escribe('#busca', 'sal'); await u.toca('Usé uno', { igual: true }); return (await u.p.locator('#aviso').innerText()).replace(/\s+/g, ' '); }, { casa: casaDe([['Sal', 0]]) });
  t('Tropiezo: guarda sin responder la pregunta', async u => { await u.registra(/^Compré/, '1 cloro Clorox'); await u.toca(/Falta responder/, { igual: true }); return await u.p.locator('.linea.falta .pide').innerText().then(x => x.replace(/\s+/g, ' ')); });
  t('Tropiezo: se registró dos veces con otro nombre; unirlos', async u => { await u.toca('Mi casa', { barra: true }); await u.toca(/^Blanqueador/); await u.toca('Editar producto'); await u.p.selectOption('#e-same', { label: 'Cloro' }); u.toques += 2; await u.toca('Unirlos'); await u.p.getByText(/Unidos/).waitFor(); return dupes(u, /cloro|blanq/); }, { casa: casaDe([['Cloro', 2], ['Blanqueador', 1]]) });
  for (let i = 0; i < J.length; i += 5) await Promise.all(J.slice(i, i + 5).map(f => f()));   // cinco teléfonos a la vez
  await cierra();
  console.log('tarea | toques | letras | preguntas | s estimados | resultado'); filas.forEach(f => console.log(f.join(' | ')));
  if (errores.length) { console.log('ERRORES', errores); process.exitCode = 1; }
})();
