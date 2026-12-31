'use strict';
// Pruebas de aceptación del apartado 10 del plan, sobre las reglas. Datos ficticios.
const test = require('node:test'), ok = require('node:assert/strict'), fs = require('fs'), path = require('path');
const N = require('../web/nucleo.js');
const T0 = Date.parse('2026-12-01T10:00:00-05:00'), D = N.DIA;
const ej = f => fs.readFileSync(path.join(__dirname, '../ejemplos', f), 'utf8');

class Casa {                                                            // imita lo que hace la pantalla
  constructor() { this.regs = new Map(); this.fichas = new Map(); }
  get e() { return N.calcular(this.regs, this.fichas); }
  p(n) { const r = N.buscar(this.e, n); ok.equal(r.length, 1, 'un solo «' + n + '», hay ' + r.length); return r[0]; }
  rev(txt, modo, ahora, x = {}) {
    const r = N.entender(txt, ahora);
    const v = { modo: r.modo || modo, tipo: r.tipo || 'purchase', at: r.at ?? ahora, src: r.src, ext: r.ext, key: r.key, cur: r.cur, lineas: r.lineas, malas: r.malas, ...x };
    v.res = N.revisar(v.lineas, v.modo, this.e, v.at); return v;
  }
  guardar(v, ahora) { const d = N.armar(v, this.e, ahora), id = N.identificador(v, this.regs); this.regs.set(id, d); return id; }
  meter(txt, modo, ahora, x) { return this.guardar(this.rev(txt, modo, ahora, x), ahora); }
  mov(t, n, q, ahora) { const id = 'm' + this.regs.size; this.regs.set(id, N.movimiento(t, this.p(n), q * 1000, ahora)); return id; }
  deshacer(id, ahora) { this.regs.set('rev-' + id, N.reversion(id, ahora)); }
}
const veinte = n => JSON.stringify({ schema_version: 1, operation: 'intake', source: 'other', external_id: n, occurred_at: '2026-12-01',
  items: ['Arroz', 'Frijoles', 'Lentejas', 'Azúcar', 'Sal', 'Aceite', 'Café', 'Té', 'Leche', 'Avena', 'Pasta', 'Atún', 'Jabón', 'Champú', 'Detergente', 'Cloro', 'Esponjas', 'Servilletas', 'Mostaza', 'Vinagre'].map((name, i) => ({ name, quantity: String(i + 1) })) });

test('1. veinte productos de una vez, sin catálogo; el mismo archivo no duplica', () => {
  const c = new Casa(), v = c.rev(veinte('f1'), null, T0);
  ok.equal(v.res.nuevos, 20); ok.equal(v.res.preguntas, 0);
  const id = c.guardar(v, T0);
  ok.equal(c.e.lista.length, 20);
  const otra = c.rev(veinte('f1'), null, T0 + D);
  ok.equal(N.repetido(otra, c.e), id); ok.equal(otra.key, v.key);
  // misma referencia con contenido distinto también se detecta
  const cambio = c.rev(veinte('f1').replace('"quantity":"1"', '"quantity":"9"'), null, T0);
  ok.notEqual(cambio.key, v.key); ok.equal(N.repetido(cambio, c.e), id);
  // otra compra real con los mismos productos: referencia distinta, sí suma
  const dos = c.rev(veinte('f2'), null, T0 + D); ok.equal(N.repetido(dos, c.e), null); ok.equal(dos.res.tuyos, 20);
  c.guardar(dos, T0 + D); ok.equal(c.p('arroz').stock, 2000); ok.equal(c.e.lista.length, 20);
});
test('2. comprar de nuevo suma; regalo sin precio suma; sin gramaje se guarda', () => {
  const c = new Casa();
  c.meter('2 detergentes', 'intake', T0); c.meter('1 detergente', 'intake', T0 + 5 * D);
  ok.equal(c.p('detergente').stock, 3000);
  c.meter(ej('regalo.json'), null, T0); c.meter('Me regalaron 6 botellas de agua', 'intake', T0 + D);
  ok.equal(c.p('agua').stock, 12000); ok.deepEqual(c.p('agua').ev.map(e => e.t), ['GIFT_IN', 'GIFT_IN']);
  ok.equal(c.p('detergente').sv, null);
});
test('3. el recuento fija, no suma; lo que no sale en la foto no cambia; se acabó no borra; desconocido no es cero', () => {
  const c = new Casa();
  c.meter('12 rollos de papel higiénico, 2 jabones', 'intake', T0);
  c.meter('3 rollos de papel higiénico', 'count', T0 + D);
  ok.equal(c.p('papel').stock, 3000); ok.equal(c.p('jabon').stock, 2000);
  c.mov('COUNT', 'papel', 0, T0 + 2 * D);
  ok.equal(c.p('papel').stock, 0); ok.equal(c.e.lista.length, 2); ok.equal(c.p('papel').ev.length, 3);
  c.meter('café', 'count', T0 + 2 * D);
  ok.equal(c.p('cafe').stock, null); ok.equal(c.p('cafe').pend, true);
  c.meter('jabón', 'intake', T0 + 3 * D);
  ok.equal(c.p('jabon').stock, 2000); ok.equal(c.p('jabon').pend, true);
  ok.ok(!N.porComprar(c.e, T0 + 3 * D).some(x => x.p.name === 'Café'), 'desconocido no se manda a comprar');
});
test('3b. ejemplos del plan: compra y luego recuento parcial', () => {
  const c = new Casa(), hoy = Date.parse('2026-12-31T10:00:00-05:00');
  c.meter(ej('compra.json'), null, hoy); c.meter(ej('recuento-parcial.json'), null, hoy);
  ok.equal(c.p('papel').stock, 8000); ok.equal(c.p('arroz').stock, 1000);
  ok.equal(c.p('detergente').stock, 1000); ok.equal(c.p('detergente').pend, true);
});
test('4. unidades: tamaño, paquete de 12, incompatibles y tamaño absurdo', () => {
  const c = new Casa();
  c.meter('2 arroces de 500 g', 'intake', T0);
  const a = c.p('arroz'); ok.equal(a.stock, 2000); ok.equal(N.tamano(a).v, 500000); ok.equal(N.cantidad(a.stock, a), '2 unidades');
  c.meter('1 paquete de 12 rollos de papel higiénico', 'intake', T0); c.mov('CONSUMED', 'papel', 1, T0 + D);
  ok.equal(c.p('papel').stock, 11000); ok.equal(N.cantidad(11000, c.p('papel')), '11 rollos');
  const v = c.rev('1 papel higiénico', 'intake', T0 + D);
  ok.equal(v.lineas[0].r.ask, 'pack'); ok.throws(() => N.armar(v, c.e, T0 + D));
  v.lineas[0].pk = 4; c.guardar(v, T0 + D); ok.equal(c.p('papel').stock, 15000);
  const x = c.rev('3 piezas de arroz de 500 g', 'count', T0 + D); ok.equal(x.lineas[0].r.ask, 'unidad');
  const k = c.rev('1 frijol de 500 kg', 'intake', T0); ok.equal(k.lineas[0].r.ask, 'tamano');
  k.lineas[0].okTam = true; k.res = N.revisar(k.lineas, k.modo, c.e, T0); ok.equal(k.res.preguntas, 0);
  // kilos con gramos sí; gramos con mililitros nunca
  c.meter('2 kg de papa', 'intake', T0); c.meter('500 g de papa', 'intake', T0); ok.equal(c.p('papa').stock, 2500000);
  ok.equal(c.rev('1 litro de papa', 'intake', T0).lineas[0].r.ask, 'unidad');
});
test('4b. un movimiento en unidad incompatible jamás se suma', () => {
  const c = new Casa(); c.meter('2 kg de papa', 'intake', T0);
  c.regs.set('x', { v: 1, t: 'PURCHASE', at: T0 + 1, rec: T0 + 1, src: 'other', lines: [{ p: c.p('papa').id, q: 3000, u: 'ml' }] });
  ok.equal(c.p('papa').stock, 2000000); ok.equal(c.p('papa').raro, true);
});
test('5. marcas y tamaños distintos no se mezclan; lo que confirmo una vez se recuerda', () => {
  const c = new Casa();
  c.meter('1 café marca Durán, 1 café marca Sittón, 1 arroz de 500 g, 1 arroz de 1 kg', 'intake', T0);
  ok.equal(c.e.lista.length, 4);
  let v = c.rev('2 café', 'intake', T0 + D); ok.equal(v.lineas[0].r.ask, 'mismo'); ok.equal(v.lineas[0].r.par.op.length, 2);
  const duran = c.e.lista.find(p => p.brand === 'Durán');
  v.lineas[0].pick = duran.id; c.guardar(v, T0 + D);
  v = c.rev('1 café', 'intake', T0 + 2 * D); ok.equal(v.res.preguntas, 0); c.guardar(v, T0 + 2 * D);
  ok.equal(c.e.prod.get(duran.id).stock, 4000);
  // «no, es otro» crea aparte
  v = c.rev('1 café molido', 'intake', T0 + 3 * D); ok.equal(v.lineas[0].r.ask, 'mismo'); v.lineas[0].pick = 'nuevo'; c.guardar(v, T0 + 3 * D);
  ok.equal(c.e.lista.length, 5);
  // plurales, tildes y mayúsculas
  c.meter('2 JABONES', 'intake', T0); ok.equal(c.rev('1 jabón', 'intake', T0).lineas[0].r.p.name, 'Jabón');
});
test('6. doble envío, dos teléfonos, deshacer, recuento atrasado y sin negativos silenciosos', () => {
  const c = new Casa(), v = c.rev('5 huevos', 'count', T0), doc = N.armar(v, c.e, T0);
  c.regs.set('r1', doc); c.regs.set('r1', doc); ok.equal(c.p('huevo').stock, 5000);
  // dos teléfonos: cada toque es un registro propio, ninguno se pierde
  const p = c.p('huevo');
  c.regs.set('a', N.movimiento('CONSUMED', p, 1000, T0 + 10)); c.regs.set('b', N.movimiento('CONSUMED', p, 1000, T0 + 10));
  ok.equal(c.p('huevo').stock, 3000);
  c.deshacer('a', T0 + 20); c.deshacer('a', T0 + 21); ok.equal(c.p('huevo').stock, 4000);
  c.regs.set('rev-rev-a', N.reversion('rev-a', T0 + 30)); ok.equal(c.p('huevo').stock, 3000, 'rehacer');
  ok.equal(c.regs.size, 5, 'nada se borra');
  // dos teléfonos crean el mismo producto a la vez: queda uno
  const d = new Casa(), a1 = d.rev('1 sal', 'intake', T0), a2 = d.rev('2 sal', 'intake', T0);
  const e0 = d.e; d.regs.set('q1', N.armar(a1, e0, T0)); d.regs.set('q2', N.armar(a2, e0, T0 + 1)); ok.equal(d.p('sal').stock, 3000);
  // compra anterior al último recuento no cambia lo ya contado
  const w = c.rev('12 huevos', 'intake', T0 + D, { at: T0 - 3 * D }); ok.equal(w.res.tarde, 1); c.guardar(w, T0 + D); ok.equal(c.p('huevo').stock, 3000);
  // recuento atrasado reproduce el saldo
  const f = new Casa(); f.meter('10 velas', 'intake', T0); f.mov('CONSUMED', 'vela', 2, T0 + 4 * D); f.meter('6 velas', 'count', T0 + 5 * D, { at: T0 + 2 * D });
  ok.equal(f.p('vela').stock, 4000);
  // negativo: no se esconde ni se recorta a cero
  f.mov('CONSUMED', 'vela', 9, T0 + 6 * D); ok.equal(f.p('vela').raro, true); ok.ok(N.porContar(f.e, T0 + 6 * D).some(x => x.name === 'Vela'));
  f.mov('COUNT', 'vela', 1, T0 + 7 * D); ok.equal(f.p('vela').raro, false); ok.equal(f.p('vela').stock, 1000);
});
test('6b. deshacer una compra importada completa', () => {
  const c = new Casa(), id = c.meter(veinte('f1'), null, T0); c.deshacer(id, T0 + 1);
  ok.equal(c.e.lista.length, 0); ok.equal(N.repetido(c.rev(veinte('f1'), null, T0), c.e), null, 'se puede volver a traer');
  const id2 = c.meter(veinte('f1'), null, T0 + 2); ok.equal(id2, id + '-2'); ok.equal(c.e.lista.length, 20);
});
test('7. consumo: 18 rollos en 20 días = 0.9; con merma 2 = 0.8; el uso anotado no se cuenta dos veces', () => {
  const arma = extra => { const c = new Casa(); c.meter('12 rollos de papel', 'count', T0); c.meter('12 rollos de papel', 'intake', T0 + 5 * D); extra && extra(c); c.meter('6 rollos de papel', 'count', T0 + 20 * D); return N.aprender(c.p('papel'), T0 + 20 * D); };
  const casi = (a, b) => ok.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);
  let a = arma(); casi(a.tasa, 900); ok.equal(a.estado, 'solo-tasa', 'un solo tramo no da fecha');
  casi(arma(c => c.mov('WASTE', 'papel', 2, T0 + 7 * D)).tasa, 800);
  casi(arma(c => c.mov('CONSUMED', 'papel', 5, T0 + 7 * D)).tasa, 900);
  ok.equal(arma(c => c.meter('papel', 'intake', T0 + 8 * D)).tasa, null, 'entrada sin cantidad: tramo no sirve');
});
test('7b. pronóstico solo con base suficiente; no toca las existencias; recomprar no es agotar', () => {
  const c = new Casa();
  c.meter('3 café', 'intake', T0); c.meter('3 café', 'intake', T0 + 30 * D); c.meter('3 café', 'intake', T0 + 58 * D);
  let a = N.aprender(c.p('cafe'), T0 + 60 * D);
  ok.equal(a.tasa, null); ok.equal(a.fecha, null); ok.equal(a.cada, 29); ok.equal(a.compras, 3); ok.equal(c.p('cafe').stock, 9000);
  const h = new Casa(); h.meter('20 rollos de papel', 'count', T0); h.meter('10 rollos de papel', 'count', T0 + 10 * D); h.meter('5 rollos de papel', 'count', T0 + 20 * D);
  const p = h.p('papel'); a = N.aprender(p, T0 + 20 * D);
  ok.equal(a.estado, 'fecha'); ok.equal(a.tasa, 750); ok.equal(Math.round((a.fecha - T0) / D * 100) / 100, 26.67); ok.equal(a.preliminar, true); ok.ok(a.entre[0] < a.fecha && a.fecha < a.entre[1]);
  ok.equal(N.porComprar(h.e, T0 + 20 * D)[0].por, 'pronto'); ok.equal(h.p('papel').stock, 5000);
  ok.equal(N.aprender(p, T0 + 55 * D).estado, 'confirmar', 'recuento viejo: pide confirmar');
});
test('7c. quien solo toca «Se acabó» también aprende, sin contar los días en que no había', () => {
  const c = new Casa(); c.meter('0 café', 'count', T0); c.meter('2 café', 'intake', T0 + 10 * D); c.mov('COUNT', 'cafe', 0, T0 + 30 * D);
  const t = N.tramos(c.p('cafe')); ok.equal(t.length, 1); ok.equal(t[0].dias, 20); ok.equal(t[0].uso, 2000);
});
test('8. precio ausente no es gratis; las monedas no se mezclan', () => {
  const c = new Casa(); c.meter(ej('compra.json'), null, Date.parse('2026-12-27T10:00:00-05:00'));
  const hoy = Date.parse('2026-12-27T12:00:00-05:00');
  ok.deepEqual(N.gasto(c.e, 30, hoy), { tot: { USD: 240 }, con: 1, n: 3 });
  const pr = N.precios(c.p('arroz')); ok.equal(pr[0].unidad, 120); ok.equal(Math.round(pr[0].medida), 240); ok.equal(N.precios(c.p('detergente')).length, 0);
  c.meter(JSON.stringify({ schema_version: 1, operation: 'intake', currency: 'EUR', items: [{ name: 'Té', quantity: '1', price_total: '3' }] }), null, hoy);
  ok.deepEqual(N.gasto(c.e, 30, hoy).tot, { USD: 240, EUR: 300 });
});
test('9. copia completa y restauración exacta', () => {
  const c = new Casa(); c.meter(veinte('f1'), null, T0); c.meter('3 rollos de papel', 'count', T0); const id = c.mov('CONSUMED', 'papel', 1, T0 + 1); c.deshacer(id, T0 + 2);
  c.fichas.set(c.p('arroz').id, { min: 2000, name: 'Arroz de la casa' });
  const o = N.leerCopia(JSON.stringify(N.copia(c.regs, c.fichas, new Map(), T0)));
  const d = new Casa(); d.regs = new Map(Object.entries(o.registros)); d.fichas = new Map(Object.entries(o.productos));
  const saldo = x => x.e.lista.map(p => [p.id, p.name, p.stock, p.min]); ok.deepEqual(saldo(d), saldo(c));
  ok.throws(() => N.leerCopia('{"app":"otra"}')); ok.throws(() => N.leerCopia(JSON.stringify({ app: 'casa-al-dia', copia: 1, registros: { a: { t: 'PURCHASE', at: 1, rec: 1, lines: [{ p: 'x', q: -5, u: 'g' }] } }, productos: {}, lista: {} })));
  ok.match(N.csvInventario(c.e), /Arroz de la casa,1,package/); ok.equal(N.csvMovimientos(c.e).split('\r\n').length, 23);
});
test('9b. entradas dañadas o maliciosas se rechazan con explicación', () => {
  const E = (s, r) => ok.throws(() => N.entender(s, T0), r);
  E('{"schema_version":1,', /incompleto/); E('{"schema_version":2,"items":[]}', /versión 1/); E('{"schema_version":1,"items":[]}', /ningún/);
  E(JSON.stringify({ schema_version: 1, items: Array(501).fill({ name: 'a', quantity: '1' }) }), /500/); E('x'.repeat(300000), /largo/);
  E('{"schema_version":1,"occurred_at":"2031-01-01","items":[{"name":"a","quantity":"1"}]}', /futuro/); E('', /Escribe/);
  const r = N.entender(JSON.stringify({ schema_version: 1, operation: 'intake', items: [{ name: 'Bien', quantity: '1' }, { quantity: '1' }, { name: 'a', quantity: '-1' }, { name: 'b', quantity: '1', quantity_unit: 'quintal' },
    { name: 'c', quantity: '0' }, { name: 'd', quantity: '1', expires_on: '2026-02-31' }, { name: 'e', quantity: '1,000' }, { name: 'f', quantity: '1', content_value: '5' }, 7] }), T0);
  ok.equal(r.lineas.length, 1); ok.equal(r.malas.length, 8); ok.ok(r.malas.every(m => m.error));
  ok.match(N.csvInventario((() => { const c = new Casa(); c.regs.set('a', { v: 1, t: 'COUNT', at: 1, rec: 1, src: 'other', lines: [{ p: 'p', q: 1000, u: 'package', d: { name: '=SUMA(A1)', u: 'package' } }] }); return c.e; })()), /'=SUMA/);
});
test('9c. CSV del plan, coma decimal y separador punto y coma', () => {
  const r = N.entender(ej('compra.csv'), T0); ok.deepEqual(r.lineas.map(l => [l.name, l.q, l.u, l.pk]), [['Arroz blanco', 2000, 'package', null], ['Papel higiénico', 1000, 'package', 12], ['Queso', 500, 'kg', null]]);
  ok.equal(r.lineas[2].exp, '2027-01-15'); ok.equal(r.src, 'csv');
  ok.equal(N.entender('Producto;Cant\nSal;1,5\n;3', T0).malas[0].n, 3);
});
test('repetidos dentro de un mismo recuento: pregunta, y puede sumar o dejar uno', () => {
  for (const [dup, q] of [['sumar', 5000], ['dejar', 2000]]) {
    const c = new Casa(), v = c.rev('2 atunes, 3 atún', 'count', T0); ok.equal(v.res.preguntas, 1); ok.equal(v.lineas[1].r.ask, 'repetido');
    v.lineas[1].dup = dup; c.guardar(v, T0); ok.equal(c.p('atun').stock, q);
  }
  const c = new Casa(); c.meter('2 atunes, 3 atún', 'intake', T0); ok.equal(c.p('atun').stock, 5000);
});
test('unir dos productos repetidos y separarlos después no pierde historial', () => {
  const c = new Casa(); c.meter('2 jabón de ropa, 1 detergente', 'intake', T0); const a = c.p('jabon').id, b = c.p('detergente').id;
  c.fichas.set(a, { same: b }); ok.equal(c.e.lista.length, 1); ok.equal(c.p('detergente').stock, 3000);
  c.fichas.set(a, { same: null }); ok.equal(c.e.lista.length, 2);
});
test('nombres distintos: sinónimos y abreviaturas preguntan, nunca se unen solos ni entran callados', () => {
  const c = new Casa(); c.meter('2 cloro, 8 rollos de papel higiénico, 1 detergente', 'count', T0);
  for (const x of ['1 blanqueador', '1 lejía', '1 clorox', '1 CLOR. CLOROX REG', '1 papel de baño', '1 PAPEL HIG 12R', '1 jabón de ropa']) ok.equal(c.rev(x, 'intake', T0).lineas[0].r.ask, 'mismo', x);
  ok.equal(c.rev('1 papel toalla', 'intake', T0).lineas[0].r.ask, null); ok.equal(N.buscar(c.e, 'jabón de ropa')[0].name, 'Detergente');
  const l = N.entender(JSON.stringify({ schema_version: 1, items: [{ name: 'CLORO CLOROX 946ML', quantity: '1' }] }), T0).lineas[0]; ok.deepEqual([l.name, l.sv, l.su], ['Cloro clorox', 946000, 'ml']);
});
test('marcas: se pregunta una vez; juntas o aparte', () => {
  let c = new Casa(); c.meter('1 cloro marca Clorox', 'count', T0);
  let v = c.rev('2 cloro marca Magia Blanca', 'intake', T0 + 1); ok.equal(v.lineas[0].r.ask, 'marca'); v.lineas[0].pick = v.lineas[0].r.par.op[0].id; v.lineas[0].g = 1; const id = c.guardar(v, T0 + 1);
  ok.equal(c.p('cloro').stock, 3000); ok.equal(N.titulo(c.p('cloro')), 'Cloro'); ok.equal(c.rev('1 cloro marca Otra', 'intake', T0 + 2).res.preguntas, 0);
  c.deshacer(id, T0 + 3); ok.equal(N.titulo(c.p('cloro')), 'Cloro · Clorox', 'deshacer también devuelve la marca');
  c = new Casa(); c.meter('1 cloro marca Clorox', 'count', T0); v = c.rev('2 cloro marca Magia Blanca', 'intake', T0 + 1); v.lineas[0].pick = 'nuevo'; c.guardar(v, T0 + 1);
  ok.equal(c.e.lista.length, 2); ok.equal(c.rev('1 cloro marca Tercera', 'intake', T0 + 2).res.preguntas, 0);
  ok.equal(c.rev('1 cloro clorox', 'intake', T0 + 2).lineas[0].r.p.brand, 'Clorox');
});
test('si queda otra marca o tamaño, no manda a comprar', () => {
  const c = new Casa(); c.meter('1 cloro marca Clorox, 2 cloro marca Magia', 'count', T0); const [a, b] = c.e.lista; const cero = (p, t) => c.regs.set('z' + t, N.movimiento('COUNT', p, 0, T0 + t));
  cero(a, 1); ok.equal(N.porComprar(c.e, T0 + 5).length, 0); cero(b, 2); ok.equal(N.porComprar(c.e, T0 + 5).length, 2);
});
test('una sola frase mezcla compra, uso y agotado, en un solo registro', () => {
  const c = new Casa(); c.meter('2 cloro, 6 huevos, 3 leches', 'count', T0);
  const v = c.rev('compré 2 leches, se acabó el cloro, usé 2 huevos', 'intake', T0 + 9); ok.equal(v.res.preguntas, 0); ok.equal(v.modo, 'intake'); const id = c.guardar(v, T0 + 9);
  ok.deepEqual(['leche', 'cloro', 'huevo'].map(x => c.p(x).stock), [5000, 0, 4000]); ok.equal(N.gasto(c.e, 30, T0 + 9).n, 1);
  ok.equal(c.rev('se acabó el cloro', 'intake', T0 + 9).modo, 'count'); ok.deepEqual(N.entenderTexto('usé 2 huevos y 1 leche').lineas.map(l => l.t), ['CONSUMED', 'CONSUMED']); ok.deepEqual(N.entenderTexto('se acabó el arroz y la leche').lineas.map(l => [l.name, l.q]), [['Arroz', 0], ['Leche', 0]]);
  ok.equal(c.rev('usé 9 huevos', 'intake', T0 + 10).lineas[0].r.ask, 'sobra'); ok.equal(c.rev('boté 1 pescado', 'intake', T0 + 10).lineas[0].r.ask, 'noesta');
  c.deshacer(id, T0 + 11); ok.deepEqual(['leche', 'cloro', 'huevo'].map(x => c.p(x).stock), [3000, 2000, 6000]);
});
test('unir dos productos ya contados suma lo de ambos; contar después fija el total', () => {
  const c = new Casa(); c.meter('2 cloro, 1 trapo', 'count', T0); const a = c.p('trapo').id, b = c.p('cloro').id;
  c.fichas.set(a, { same: b, sameAt: T0 + 5 }); ok.equal(c.p('cloro').stock, 3000); c.mov('CONSUMED', 'cloro', 1, T0 + 6); ok.equal(c.p('cloro').stock, 2000);
  c.mov('COUNT', 'cloro', 1, T0 + 9); ok.equal(c.p('cloro').stock, 1000); ok.equal(N.tramos(c.p('cloro')).length, 0);
});
test('cortes: muslo y alas van separados, se escriban como se escriban', () => {
  const c = new Casa(); c.meter('1 pollo muslo, 2 pollo alas', 'count', T0); ok.equal(c.e.lista.length, 2);
  const va = x => { const r = c.rev(x, 'intake', T0 + 1).lineas[0].r; return r.ask || (r.p ? r.p.name : 'nuevo'); };
  for (const x of ['1 muslo de pollo', '2 muslos de pollo', '1 POLLO MUSLO']) ok.equal(va(x), 'Pollo muslo', x);
  for (const x of ['1 alas de pollo', '3 alitas de pollo', '1 pollo alas']) ok.equal(va(x), 'Pollo alas', x);
  ok.equal(va('1 pechuga de pollo'), 'nuevo'); ok.equal(va('1 muslo de pavo'), 'nuevo'); ok.equal(va('1 contramuslo de pollo'), 'nuevo');
  ok.equal(va('1 muslos'), 'mismo'); ok.equal(va('1 pollo'), 'mismo');
  c.mov('COUNT', 'muslo', 0, T0 + 2); ok.deepEqual(N.porComprar(c.e, T0 + 3).map(x => x.p.name), ['Pollo muslo'], 'aunque queden alas');
  const d = new Casa(); d.meter('1 pollo', 'count', T0); d.meter('1 muslo de pollo, 1 pollo muslo, 1 alas de pollo', 'intake', T0 + 1, {}); ok.equal(d.e.lista.length, 3);
  ok.equal(d.rev('1 detergente Ala', 'intake', T0).lineas[0].r.nuevo, true);
});
test('dictado de corrido: separa sin comas y no rompe lo que ya se entendía', () => {
  const v = t => N.entenderTexto(t).lineas.map(l => [l.name, l.q === null ? null : l.q / 1000, l.pk]);
  ok.deepEqual(v('tengo dos arroces tres atunes un aceite cuatro leches y medio queso').map(x => x.slice(0, 2)), [['Arroz', 2], ['Atun', 3], ['Aceite', 1], ['Leche', 4], ['Queso', .5]]);
  ok.deepEqual(v('2 cloro 3 latas de atún').map(x => x.slice(0, 2)), [['Cloro', 2], ['Atún', 3]]);
  ok.deepEqual(v('2 papel higiénico 12 rollos'), [['Papel higiénico', 2, 12]]);
  for (const x of ['1 leche dos pinos', '2 cajas de 6 leches', '1 aceite 1 litro', '1 paquete de 12 rollos de papel higiénico', 'cloro 2', '2 lb de muslo de pollo']) ok.equal(v(x).length, 1, x);
  ok.equal(N.enredado(N.entender('2 arroz, 1 cloro', T0)), false); ok.equal(N.enredado(N.entender('arroz como cuatro leche también cinco huevos', T0)), true);
});
test('tabla de otra IA: con saludo, bloque de código, unidades pegadas y casillas vacías', () => {
  const t = '¡Claro! Aquí tienes:\n\nFecha: 2026-07-15\nFactura: A-0099\n\n```\n| Nombre | Marca | Cantidad | Tamaño | Precio total |\n|---|---|---:|---|---|\n| Arroz blanco | - | 2 | 500 g | $2.40 |\n| Papel higiénico | Scott | 12 rollos | | |\n| Muslo de pollo | | 3 lb | | B/. 5.10 |\n| Atún | N/A | 1 | 6 x 140 g | |\n| Sal | | ? | grande | |\n```\n¿Quieres que agregue algo más?';
  const r = N.entender(t, T0); ok.equal(r.malas.length, 0); ok.equal(r.ext, 'A-0099'); ok.equal(N.fechaISO(r.at), '2026-07-15');
  ok.deepEqual(r.lineas.map(l => [l.name, l.brand, l.q, l.u, l.sv, l.su, l.pk, l.price]), [['Arroz blanco', null, 2000, 'package', 500000, 'g', null, 240], ['Papel higiénico', 'Scott', 12000, 'roll', null, null, null, null], ['Muslo de pollo', null, 3000, 'lb', null, null, null, 510], ['Atún', null, 1000, 'package', 140000, 'g', 6, null], ['Sal', null, null, 'package', null, null, null, null]]);
  ok.equal(N.entender('nombre\tmarca\tcantidad\ttamaño\nArroz\t\t2\t500 g', T0).lineas[0].sv, 500000, 'tabla copiada del chat, con tabuladores');
  ok.equal(N.entender('Listo:\n```json\n{"schema_version":1,"items":[{"name":"Sal","quantity":"1"}]}\n```\nAvísame.', T0).lineas.length, 1);
  ok.equal(N.entender(t, T0).key, r.key, 'la misma respuesta dos veces se reconoce');
});
test('factura copiada como texto: sin totales ni pagos; planilla con varias fechas avisa', () => {
  const f = 'SUPER 99\nRUC 123-456\nARROZ BLANCO 500G   2 x 1.20   2.40\n7451234567890 LECHE ENTERA 1L  1.60\nSUBTOTAL 4.00\nITBMS 0.00\nTOTAL 4.00\nVISA ****1234 4.00', r = N.entender(f, T0);
  ok.deepEqual(r.lineas.map(l => [l.name, l.q, l.price]), [['Arroz blanco', 2000, 240], ['Leche entera', 1000, 160]]); ok.equal(r.supuse, true); ok.equal(r.modo, 'intake'); ok.ok(r.key);
  const c = N.entender('Fecha,Descripción,Cantidad,Precio,Total\n2026-07-01,Arroz,2,1.20,2.40\n2026-07-09,Leche,1,1.60,1.60', T0); ok.equal(c.fechas.length, 2); ok.equal(c.lineas[0].price, 240);
});
test('contar la despensa y subir la factura del mismo día no suma doble', () => {
  const c = new Casa(); c.meter('2 arroz, 1 leche', 'count', T0); const v = c.rev('nombre,cantidad\nArroz,2\nSal,1', 'intake', T0 + 36e5); v.src = 'csv';
  ok.deepEqual(N.contadoAntes(v, T0 + 36e5).map(p => p.name), ['Arroz']); v.orden = 'antes'; v.at = T0 - 1; N.revisar(v.lineas, 'intake', c.e, v.at); c.guardar(v, T0 + 36e5); ok.equal(c.p('arroz').stock, 2000); ok.equal(c.p('sal').stock, 1000);
  ok.equal(N.contadoAntes(c.rev('1 arroz', 'intake', T0 + 4e6), T0 + 4e6).length, 0, 'una compra suelta escrita a mano no pregunta');
});
test('hablado de corrido: cada verbo abre su frase y no hace falta elegir antes', () => {
  const v = t => { const r = N.entenderTexto(t); return [r.modo, ...r.lineas.map(l => [l.name, l.q === null ? null : l.q / 1000, l.t || (l.fin ? 'fin' : l.hay ? 'hay' : '')].join(' ').trim())]; };
  ok.deepEqual(v('compré dos leches se acabó el cloro usé dos huevos'), ['intake', 'Leche 2', 'Cloro 0 fin', 'Huevo 2 CONSUMED']);
  ok.deepEqual(v('compré 2 leches y quedan 3 rollos de papel'), ['intake', 'Leche 2', 'Papel 3 hay']);
  ok.deepEqual(v('tengo dos arroces y tres atunes ya no hay café'), ['count', 'Arroz 2 hay', 'Atun 3 hay', 'Café 0 fin']);
  ok.deepEqual(v('eh bueno compré dos arroces'), ['intake', 'Arroz 2']); ok.deepEqual(v('dos arroces tres atunes'), [null, 'Arroz 2', 'Atun 3']);
  ok.deepEqual(v('1 bote de crema'), [null, 'Crema 1']); ok.deepEqual(v('boté una leche'), ['count', 'Leche 1 WASTE']); ok.deepEqual(v('me regalaron dos vinos'), ['intake', 'Vino 2']);
  const c = new Casa(); c.meter('8 rollos de papel higiénico, 1 leche, 2 cloro', 'count', T0); const r = c.rev('compré 2 leches y quedan 3 rollos de papel higiénico se acabó el cloro', 'intake', T0 + 9); ok.equal(r.res.preguntas, 0); const id = c.guardar(r, T0 + 9);
  ok.deepEqual(['leche', 'papel', 'cloro'].map(x => c.p(x).stock), [3000, 3000, 0]); c.deshacer(id, T0 + 10); ok.deepEqual(['leche', 'papel', 'cloro'].map(x => c.p(x).stock), [1000, 8000, 2000]);
});
test('10. volumen: 2.000 productos, 50.000 movimientos y 500 líneas', () => {
  const c = new Casa(), u = i => 'p' + (i % 2000); let r = 0;
  for (let d = 0; d < 5000; d++) c.regs.set('d' + d, { v: 1, t: d < 200 ? 'PURCHASE' : ['PURCHASE', 'COUNT', 'CONSUMED'][d % 3], at: T0 + d * 6e5, rec: T0 + d * 6e5, src: 'other',
    lines: Array.from({ length: 10 }, () => { const i = r++; return { p: u(i), q: 5000, u: 'package', al: 'cosa' + (i % 2000) + '||', ...(i < 2000 ? { d: { name: 'Cosa' + i + ' rara' + (i % 7), u: 'package' } } : {}) }; }) });
  let t = performance.now(); const e = c.e, t1 = performance.now() - t; ok.equal(e.lista.length, 2000);
  t = performance.now(); N.buscar(e, 'cosa19'); const t2 = performance.now() - t;
  const ls = Array.from({ length: 500 }, (_, i) => N.lineaVacia({ name: 'Cosa' + i * 3 + ' rara' + (i * 3 % 7), q: 1000 }));
  t = performance.now(); N.revisar(ls, 'intake', e, T0 + 1e9); const t3 = performance.now() - t;
  t = performance.now(); N.porComprar(e, T0 + 4e9); const t4 = performance.now() - t;
  console.log(`   calcular ${t1.toFixed(0)} ms · buscar ${t2.toFixed(1)} ms · revisar 500 líneas ${t3.toFixed(0)} ms · por comprar ${t4.toFixed(0)} ms`);
  ok.ok(t2 < 300 && t1 < 1500 && t3 < 3000);
});
