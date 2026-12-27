import test from 'node:test'; import assert from 'node:assert/strict';
import { CFG, FOCOS } from '../src/config.js';
import { EJERCICIOS, ejercicio, respiracion } from '../src/catalogo.js';
import { ESCENAS, resolver, dibujar, dibujarEquipo } from '../src/figuras.js';
import * as C from '../src/cargas.js'; import { recomendar, cambioDe, sinMejorar } from '../src/motor.js'; import * as P from '../src/plan.js'; import * as D from '../src/datos.js';
import { nivelDe, metaDe } from '../src/mapa.js'; import { abrirAlmacen, motorMemoria, guardarSesion, K } from '../src/almacen.js'; import { interpretar } from '../src/lector.js';

const AH = new Date(2026, 5, 15, 18).getTime(), DIA = 864e5;
const par = v => ({ k: 'par', v, u: 'kg' }), una = v => ({ k: 'una', v, u: 'kg' });
let n = 0; const ser = (carga, reps, margen = 2, o = {}) => ({ id: 's' + ++n, tipo: 'trabajo', carga, reps, margen, tecnica: 'buena', molestia: 'no', ...o });
const ses3 = (carga, reps, m = 2, o) => [1, 2, 3].map(() => ser(carga, reps, m, o)), expo = (series, d = 3) => ({ at: AH - d * DIA, series, previstas: 3 });
const curl = ejercicio('curl_mancuernas'), ops = [18, 20, 22].map(par);
const rec = o => recomendar({ ej: curl, ops, estado: 'ok', perfil: { nivel: 'intermedio' }, rango: [8, 12], previstas: 3, expos: [], hoy: [], ahora: AH, ...o });
function gym(pesos = [[4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 1], [16, 2], [20, 2]]) { const g = C.gimnasioNuevo('G'); g.eq.mancuernas = { hay: true, confirmadas: true, unidad: 'kg', pesos: pesos.map(([p, n]) => ({ p, n })) }; for (const k in g.eq) if (k.startsWith('maq')) C.nuevaTabla(g.eq[k], { unidad: 'nivel', pos: C.posicionesSinKg(12) }); return g; }
const perfil = (o = {}) => D.perfilNuevo({ alias: 'Prueba', edad: 30, nivel: 'intermedio', ...o });
const ctx = (o = {}) => ({ perfil: perfil(), gym: gym(), sesiones: [], ahora: AH, minutos: 45, foco: 'espalda', fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ...o });

test('ejemplo del encargo: 20 kg 3×12 dos veces -> 22 × 8', () => {
  const r = rec({ expos: [expo(ses3(par(20), 12), 6), expo(ses3(par(20), 12), 3)] });
  assert.equal(r.accion, 'subir'); assert.deepEqual(r.carga, par(22)); assert.equal(r.reps, 8); assert.match(r.motivo, /20 kg por mano.*3 series de 12 en dos sesiones/); assert.equal(r.confianza, 'alta');
});
test('acepta 22 y hace 5: vuelve a 20; con 10 mantiene lo real', () => {
  const expos = [expo(ses3(par(20), 12), 6), expo(ses3(par(20), 12), 3)];
  const r = rec({ expos, hoy: [ser(par(22), 5, 0)] }); assert.equal(r.accion, 'reducir'); assert.equal(r.carga.v, 20);
  assert.equal(rec({ expos, hoy: [ser(par(20), 10, 2)] }).carga.v, 20);
});
test('es determinista', () => { const e = { expos: [expo(ses3(par(18), 9))] }; assert.deepEqual(rec(e), rec(e)); assert.ok(rec(e).version); });
test('principiante necesita dos sesiones comparables', () => {
  const p = { nivel: 'principiante' }, a = expo(ses3(par(20), 12), 6), b = expo(ses3(par(20), 12), 3);
  assert.equal(rec({ perfil: p, expos: [b] }).accion, 'mantener'); assert.equal(rec({ perfil: p, expos: [a, b] }).accion, 'subir'); assert.equal(rec({ expos: [b] }).accion, 'subir');
});
test('sin historial: calibra y no usa edad ni sexo', () => {
  const r = rec({ perfil: { nivel: 'avanzado', edad: 25, sexo: 'hombre' } }), s = rec({ perfil: { nivel: 'avanzado', edad: 70, sexo: 'mujer' } });
  assert.equal(r.accion, 'calibrar'); assert.equal(r.tipo, 'aprox'); assert.equal(r.confianza, 'baja'); assert.deepEqual(r, s);
});
test('antecedente «12 kg máximo 8» propone menos y submáximo', () => {
  const o = [8, 10, 12, 14].map(par), r = rec({ ops: o, antecedente: { carga: par(12), reps: 8, at: AH } });
  assert.equal(r.carga.v, 10); assert.equal(r.accion, 'comprobar'); assert.equal(r.tipo, 'aprox');
  assert.equal(rec({ ops: o, antecedente: { carga: par(12), reps: 8, at: AH - 200 * DIA } }).carga.v, 8);
});
test('dolor detiene; rechazo no vuelve a subir; energía baja tampoco', () => {
  assert.equal(rec({ hoy: [ser(par(18), 10, 2, { molestia: 'nueva' })] }).accion, 'detener');
  const expos = [expo(ses3(par(20), 12), 6), expo(ses3(par(20), 12), 3)];
  assert.equal(rec({ expos, rechazo: true }).carga.v, 20); assert.equal(rec({ expos, energia: 'baja' }).carga.v, 20);
  assert.equal(rec({ hoy: [ser(par(18), 12, 3)], rechazo: true }).accion, 'mantener'); assert.equal(rec({ hoy: [ser(par(18), 12, 3)] }).accion, 'subir');
});
test('esfuerzo desconocido o series faltantes no suben', () => {
  assert.equal(rec({ expos: [expo(ses3(par(20), 12, null))] }).accion, 'comprobar');
  assert.equal(rec({ expos: [expo(ses3(par(20), 12).slice(0, 2))] }).accion, 'comprobar');
  assert.equal(rec({ expos: [expo(ses3(par(20), 12, 0))] }).accion, 'mantener');
});
test('tope del inventario y saltos grandes', () => {
  const o = [32, 36].map(par), r = rec({ ops: o, expos: [expo(ses3(par(36), 12), 6), expo(ses3(par(36), 12), 3)] }); assert.equal(r.accion, 'consolidar'); assert.equal(r.siguiente, null);
  const e2 = [expo(ses3(par(10), 12), 6), expo(ses3(par(10), 12), 3)]; assert.equal(rec({ ops: [10, 12].map(par), expos: e2 }).accion, 'comprobar_salto');
  assert.equal(rec({ ops: [4, 6].map(par), expos: [expo(ses3(par(4), 12), 6), expo(ses3(par(4), 12), 3)] }).accion, 'consolidar');
});
test('4 kg excesivos llevan a una variante', () => { const e = ejercicio('elevacion_lateral'); const r = recomendar({ ej: { ...e, acc: 'press_hombro_maquina' }, ops: [par(4), par(6)], perfil: { nivel: 'principiante' }, rango: [10, 12], hoy: [ser(par(4), 4, 0)], ahora: AH }); assert.equal(r.accion, 'variante'); assert.ok(r.alternativa); });
test('pausa larga y dos bajones revisan antes de subir', () => {
  assert.equal(rec({ expos: [expo(ses3(par(20), 12), 40)] }).accion, 'calibrar'); assert.equal(rec({ expos: [expo(ses3(par(20), 12), 40)] }).carga.v, 18);
  assert.equal(rec({ expos: [expo(ses3(par(20), 11), 9), expo(ses3(par(20), 9), 6), expo(ses3(par(20), 8), 3)] }).accion, 'revisar');
});
test('nunca propone cargas fuera de la escalera', () => {
  for (const nivel of ['principiante', 'avanzado']) for (const c of ops) for (let r = 1; r <= 15; r++) for (const m of [0, 1, 2, 3, null]) for (const hoy of [[], [ser(c, r, m)], [ser(c, r, m, { tipo: 'aprox' })]]) for (const expos of [[], [expo(ses3(c, r, m))]]) { const x = rec({ perfil: { nivel }, hoy, expos }); for (const y of [x.carga, x.entrada, x.siguiente?.carga]) if (y) assert.ok(ops.some(o => o.v === y.v), JSON.stringify(y)); if (x.reps) assert.ok(x.reps >= 6 && x.reps <= 12); }
});
test('placas sin kg: posición nunca se vuelve kilos ni porcentaje', () => {
  const g = gym(), e = ejercicio('jalon'), o = C.opciones(e, g); assert.equal(o.ops.length, 12); assert.ok(o.ops.every(x => x.v === null && x.u === 'nivel')); assert.equal(C.fmtCarga(o.ops[5]), 'Posición 6'); assert.equal(C.salto(o.ops[4], o.ops[5]), null);
  const r = recomendar({ ej: e, ops: o.ops, perfil: { nivel: 'intermedio' }, rango: [8, 12], expos: [expo(ses3(o.ops[5], 12))], ahora: AH }); assert.equal(r.accion, 'subir'); assert.equal(r.carga.pos, '7'); assert.doesNotMatch(r.motivo, /kg|%/);
});
test('corregir la tabla conserva lo registrado', () => {
  const g = gym(), c = g.eq.maq_jalon, v1 = C.opciones(ejercicio('jalon'), g).ops[2]; const s = ser(v1, 10);
  C.nuevaTabla(c, { unidad: 'kg', pos: C.serieUniforme(12, 5, 5) }); assert.equal(c.tabla.v, 2); assert.equal(c.tablas.length, 1); assert.equal(s.carga.v, null); assert.equal(s.carga.tv, 1); assert.equal(C.opciones(ejercicio('jalon'), g).ops[2].v, 15);
});
test('mancuernas: pares y unidades sueltas, sin inventar', () => {
  const g = gym(); assert.ok(!C.opciones(curl, g).ops.some(o => o.v === 14)); assert.ok(C.opciones(ejercicio('sentadilla_copa'), g).ops.some(o => o.v === 14));
  assert.equal(C.fmtCarga(par(12)), '12 kg por mano'); assert.equal(C.fmtCarga(una(12)), '12 kg en total'); g.eq.mancuernas.confirmadas = false; assert.equal(C.opciones(curl, g).ops.length, 0);
});
test('barra: solo totales armables con los discos reales', () => {
  const g = gym(); g.eq.barra = { hay: true, barras: [{ p: 20 }] }; g.discos = { unidad: 'kg', lista: [{ p: 10, n: 2 }, { p: 5, n: 4 }, { p: 2.5, n: 1 }] };
  assert.deepEqual(C.opciones(ejercicio('remo_barra'), g).ops.map(o => o.v), [20, 30, 40, 50, 60]); assert.match(C.fmtCarga(C.opciones(ejercicio('remo_barra'), g).ops[4]), /60 kg \(barra 20 \+ 10 \+ 5 \+ 5 por lado\)/);
});
test('lista pegada', () => {
  assert.deepEqual(C.leerLista('1=5kg, 2=10, 3=?').pos, [{ e: '1', kg: 5 }, { e: '2', kg: 10 }, { e: '3', kg: null }]); assert.deepEqual(C.leerLista('2,5; 5; 7,5 kg').pos.map(p => p.kg), [2.5, 5, 7.5]); assert.deepEqual(C.leerLista('4, 6, 8').pos.map(p => p.kg), [4, 6, 8]);
});

test('la rutina nunca baja del mínimo por falta de tiempo', () => {
  for (const f of ['espalda', 'pecho', 'pierna', 'empuje', 'completo', 'biceps', 'hombros']) for (const m of [5, 20, 45, 75, 120]) {
    const p = P.proponer(ctx({ foco: f, minutos: m })); for (const b of p.bloques) assert.ok(b.n >= P.minimoBloque(b.g) && !b.dividido, `${f} ${m} ${JSON.stringify(b)}`);
    assert.equal(p.requiereAceptar, !p.cabe); if (p.cabe) assert.ok(p.estMin - p.pruebasMin <= m * 1.05 + 1); else { assert.equal(p.opciones[0].id, 'ampliar'); assert.ok(p.opciones[0].min >= p.completoMin); }
  }
});
test('con poco tiempo se sugiere un grupo que cabe completo', () => { for (const m of [30, 45, 60]) { const c = ctx({ minutos: m }), g = P.sugerirFoco(c), p = P.proponer({ ...c, foco: g.foco }); assert.ok(p.cabe && !p.corto, `${m} ${g.foco} ${p.completoMin}`); } });
test('los descansos se incluyen en el tiempo y respetan lo ajustado', () => {
  const a = P.proponer(ctx({ minutos: 90 })), id = a.items[0].ejId, b = P.proponer(ctx({ minutos: 90, perfil: perfil({ descansos: { [id]: 240 } }) }));
  assert.equal(b.items.find(i => i.ejId === id).descanso, 240); assert.ok(b.completoMin > a.completoMin); assert.ok(a.items.every(i => i.descanso >= 60)); assert.ok(P.minutosDescanso(a.items) > 10 && P.minutosDescanso(a.items) < a.estMin);
});
test('grupos pequeños 3, grandes 4, series 3–5, reps 6–12, en todos los focos', () => {
  const g = C.gimnasioNuevo('C', 'completo'); g.eq.mancuernas = gym().eq.mancuernas; g.eq.barra.barras = [{ p: 20 }]; g.discos.lista = [{ p: 10, n: 4 }];
  for (const f in FOCOS) for (const nivel of ['principiante', 'avanzado']) { const p = P.proponer(ctx({ foco: f, minutos: 240, gym: g, perfil: perfil({ nivel }), energia: 'alta' })); for (const b of p.bloques) if (!b.corto) assert.equal(b.n, P.minimoBloque(b.g)); assert.equal(new Set(p.items.map(i => i.ejId)).size, p.items.length); for (const i of p.items) { assert.ok(i.series >= 3 && i.series <= 5); assert.ok(i.rango[0] >= 6 && i.rango[1] <= 12); } }
});
test('equipo base: todos los focos principales alcanzan su mínimo', () => { for (const f of ['pecho', 'espalda', 'pierna', 'hombros', 'biceps', 'triceps', 'pantorrillas']) for (const nivel of ['principiante', 'intermedio']) { const p = P.proponer(ctx({ foco: f, minutos: 240, perfil: perfil({ nivel }) })); assert.ok(p.bloques.every(b => !b.corto), f + nivel + JSON.stringify(p.bloques)); } });
test('equipo ocupado y restricciones se respetan también al sustituir', () => {
  const p = P.proponer(ctx({ fuera: ['maq_jalon'], minutos: 90 })); assert.ok(!p.items.some(i => i.ejId.startsWith('jalon')));
  const c = ctx({ perfil: perfil({ restricciones: { movimientos: ['sobre_cabeza'], zonas: [], ejercicios: [] } }), foco: 'hombros', minutos: 90 }); assert.ok(P.proponer(c).items.every(i => !ejercicio(i.ejId).mov.includes('sobre_cabeza')));
  assert.ok(P.alternativas('elevacion_lateral', c).every(a => !a.e.mov.includes('sobre_cabeza'))); const alt = P.alternativas('sentadilla_barra', ctx()); assert.equal(alt[0].falta.length, 0); assert.ok(alt.some(a => a.e.id === 'prensa' && a.falta.length));
});
test('recorte a mitad de sesión solo toca lo pendiente', () => { const p = P.proponer(ctx({ minutos: 90 })); const r = P.recortar(p.items.slice(1), 10, perfil()); assert.ok(r.quedan.length < 3 && r.min <= 11); assert.equal(r.quedan.length + r.fuera.length, p.items.length - 1); });
test('duración: el último descanso no se cuenta dos veces y cuenta ambos lados', () => { const e = ejercicio('curl_mancuernas'), it = { ejId: e.id, series: 3, rango: [8, 12], descanso: 60 }; assert.equal(P.segundosItem(it, e), 3 * 40 + 120); assert.equal(P.segundosItem(it, { ...e, uni: 1 }), 3 * 92 + 120); });

function historia(k = 15, p = perfil(), g = gym()) { p.gymId = g.id; const out = []; for (let i = 0; i < k; i++) { const t = AH - (k - i) * 2 * DIA, c = { perfil: p, gym: g, sesiones: out, ahora: t, minutos: 45, foco: 'biceps', fuera: [], zonasHoy: [], energia: 'normal' }, s = D.sesionNueva({ perfil: p, gym: g, prop: P.proponer(c), minutos: 45, ahora: t }); s.ejercicios.forEach(x => [0, 1, 2].forEach(j => D.ponerSerie(s, x.id, { ...ser(par(10), 8 + (i + j) % 4), id: `${s.id}-${x.ejId}-${j}` }))); out.push(D.cerrarSesion(s, t + 24e5)); } return { perfil: p, gimnasios: [g], sesiones: out }; }
const aplicar = (act, r) => ({ perfil: r.perfil || act.perfil, gimnasios: [...act.gimnasios.filter(g => !r.gimnasios.some(x => x.id === g.id)), ...r.gimnasios], sesiones: [...act.sesiones.filter(s => !r.borrar.includes(s.id) && !r.sesiones.some(x => x.id === s.id)), ...r.sesiones] });
test('15 sesiones: exportar, importar dos veces y sesión 16', () => {
  const h = historia(), txt = JSON.stringify(D.exportar(h)), v = D.validar(txt); assert.ok(v.ok, v.error);
  let a = { perfil: null, gimnasios: [], sesiones: [] }; a = aplicar(a, D.resolverImportacion(v.datos, a, 'fusionar')); a = aplicar(a, D.resolverImportacion(D.validar(txt).datos, a, 'fusionar'));
  assert.equal(a.sesiones.length, 15); assert.deepEqual(a.sesiones, JSON.parse(JSON.stringify(h.sesiones))); assert.equal(JSON.stringify(D.exportar(a).sesiones), JSON.stringify(D.exportar(h).sesiones));
  a.sesiones.push(D.sesionNueva({ perfil: a.perfil, gym: a.gimnasios[0], ahora: AH, libre: true })); assert.equal(a.sesiones.length, 16); const k = C.clave(curl, a.gimnasios[0]); assert.equal(D.exposiciones(a.sesiones, k).length, D.exposiciones(h.sesiones, k).length); assert.doesNotMatch(txt, /data:image/);
});
test('archivo dañado, futuro, ajeno o con conflicto', () => {
  const h = historia(2), d = D.exportar(h), malo = f => { const x = JSON.parse(JSON.stringify(d)); f(x); return D.validar(JSON.stringify(x)); };
  assert.ok(!D.validar('{"app":').ok); assert.match(malo(x => { x.esquema = 99; }).error, /más nueva/); assert.ok(!malo(x => { x.sesiones[0].perfilId = 'otro'; }).ok); assert.ok(!malo(x => { x.sesiones[0].ejercicios[0].series[0].reps = 9999; }).ok); assert.ok(!malo(x => { x.sesiones[1].id = x.sesiones[0].id; }).ok); assert.ok(!malo(x => { x.sesiones[0].ejercicios[0].series[0].carga.u = 'arrobas'; }).ok);
  const x = JSON.parse(JSON.stringify(d)); x.sesiones[0].ejercicios[0].series[0].reps = 6; const r = D.resolverImportacion(x, h, 'fusionar'); assert.equal(r.resumen.conflictos.length, 1); assert.equal(r.sesiones.length, 0); assert.equal(D.resolverImportacion(x, h, 'fusionar', 'archivo').sesiones.length, 1);
  assert.throws(() => D.resolverImportacion(x, { perfil: null, gimnasios: [], sesiones: h.sesiones.map(s => ({ ...s, perfilId: 'perfil-z' })) }, 'fusionar'));
});
test('mismo alias, datos separados', () => { const a = historia(3, perfil({ alias: 'Ale' })), b = historia(2, perfil({ alias: 'Ale' })); assert.notEqual(a.perfil.id, b.perfil.id); const ids = new Set(a.sesiones.map(s => s.id)); assert.ok(b.sesiones.every(s => !ids.has(s.id))); assert.notEqual(D.nombreArchivo(a.perfil), D.nombreArchivo(b.perfil)); assert.ok(!JSON.stringify(D.exportar(a)).includes(b.perfil.id)); });
test('sesión parcial, vacía, doble guardado y día asistido', () => {
  const p = perfil(), g = gym(), prop = P.proponer(ctx({ minutos: 45 })), s = D.sesionNueva({ perfil: p, gym: g, prop, ahora: AH }), q = ser(par(10), 10); D.ponerSerie(s, s.ejercicios[0].id, q); D.ponerSerie(s, s.ejercicios[0].id, q); assert.equal(s.ejercicios[0].series.length, 1); D.cerrarSesion(s, AH + 6e5); assert.equal(s.estado, 'parcial'); assert.equal(s.ejercicios[1].estado, 'sin_registrar'); assert.equal(s.ejercicios[1].series.length, 0);
  const v = D.cerrarSesion(D.sesionNueva({ perfil: p, gym: g, prop, ahora: AH }), AH + 1e5); assert.equal(v.estado, 'sin_registros'); assert.ok(!D.asistio(v)); const r = D.resumenAsistencia([s, { ...s, id: 'z' }, v], '2026-06-01', '2026-06-30'); assert.equal(r.sesiones, 2); assert.equal(r.dias, 1);
});
test('almacén: orden, fallo de escritura y unión sin duplicar', async () => {
  const m = motorMemoria(); let falla = false; const al = await abrirAlmacen({ ...m, lote: o => falla ? Promise.reject(new Error('lleno')) : m.lote(o) });
  const p = perfil(), s = D.sesionNueva({ perfil: p, gym: gym(), prop: P.proponer(ctx()), ahora: AH }), q = ser(par(10), 10); D.ponerSerie(s, s.ejercicios[0].id, q); await guardarSesion(al, s); await guardarSesion(al, s);
  const copia = structuredClone(s); D.ponerSerie(copia, s.ejercicios[0].id, ser(par(10), 9)); await guardarSesion(al, copia); D.ponerSerie(s, s.ejercicios[0].id, ser(par(10), 8)); await guardarSesion(al, s); assert.equal((await al.leer(K.sesion(p.id, s.id))).ejercicios[0].series.length, 3);
  falla = true; D.ponerSerie(s, s.ejercicios[0].id, ser(par(10), 7)); await assert.rejects(guardarSesion(al, s)); falla = false; await guardarSesion(al, s); assert.equal((await al.todos(K.sesiones(p.id)))[0][1].ejercicios[0].series.length, 4);
});
test('récord de carga y de repeticiones son distintos', () => { const r = D.records([expo([ser(par(20), 12), ser(par(22), 6), ser(par(20), 11), ser(par(36), 20, 2, { tipo: 'aprox' })])]); assert.equal(r.carga.carga.v, 22); assert.equal(r.reps.reps, 12); assert.equal(D.comparar([expo(ses3(par(20), 9))], 'carga', par(20)).n, 3); });

test('lector: etiquetas, huecos, dudas y numeración sin kg', () => {
  const f = (v, i, conf = 95) => ({ t: String(v), conf, x: 10, y: i * 30, w: 20, h: 15 }); const r = interpretar([f('5kg', 0), f(10, 1), f(20, 3), f(25, 4, 40)]); assert.equal(r.unidad, 'kg'); assert.deepEqual(r.filas.map(x => x.estado), ['Leído', 'Leído', 'Sin identificar', 'Leído', 'Dudoso']);
  assert.ok(interpretar([1, 2, 3, 4].map((v, i) => f(v, i))).soloNumeracion); assert.equal(interpretar([]).filas.length, 0);
});
test('catálogo: figura propia, anatomía posible y ficha completa', () => {
  const vistos = new Set();
  for (const e of EJERCICIOS) {
    const s = ESCENAS[e.id]; assert.ok(s, e.id); const svg = [0, .5, 1].map(t => dibujar(e.id, { t })).join(''); assert.ok(!/NaN|undefined/.test(svg), e.id); assert.ok(!vistos.has(svg), 'figura repetida ' + e.id); vistos.add(svg);
    assert.ok(e.guia.prep.length && e.guia.pos && e.guia.eje.length === 4 && e.guia.err.length >= 2 && e.guia.bien && e.guia.sen && e.guia.cue.length >= 2, e.id); assert.ok(respiracion(e, 1) !== respiracion(e, 3)); for (const q of e.eq.flat()) assert.ok(q === 'peso_corporal' || dibujarEquipo(q), q);
    if (!s.v) for (const p of [s.a, s.b]) { const J = resolver(p); for (const [m, a, b, k] of [['codo', J.br.a1, J.br.a2, 1], ['rodilla', J.pi.a1, J.pi.a2, -1], ['codo2', J.br2.a1, J.br2.a2, 1], ['rodilla2', J.pi2.a1, J.pi2.a2, -1]]) { const fl = ((b - a) * k % 360 + 540) % 360 - 180; assert.ok(fl >= -8 && fl <= 170, `${e.id} ${m} ${Math.round(fl)}°`); } }
  }
  assert.equal(respiracion(ejercicio('jalon'), 1), 'Suelta el aire'); assert.equal(respiracion(ejercicio('sentadilla_copa'), 1), 'Toma aire'); assert.ok(CFG.repsMin === 6);
});

test('gimnasio típico: completo desde el inicio, marcado por revisar y sin pisar lo registrado', () => {
  for (const u of ['kg', 'lb']) { const g = C.gimnasioNuevo('T', 'completo'); assert.ok(C.sinDatos(g).length > 8); C.rellenarTipico(g, u); assert.deepEqual(C.sinDatos(g), []);
    for (const f of ['espalda', 'pecho', 'pierna', 'hombros', 'biceps', 'triceps']) { const p = P.proponer(ctx({ gym: g, foco: f, minutos: 90 })); assert.ok(!p.corto); for (const i of p.items) assert.ok(C.opciones(ejercicio(i.ejId), g).ops.length, `${u} ${i.ejId}`); }
    const o = C.opciones(ejercicio('jalon_pecho') || ejercicio(P.proponer(ctx({ gym: g, foco: 'espalda', minutos: 90 })).items.find(i => ejercicio(i.ejId).carga === 'maq').ejId), g).ops; assert.equal(o[0].u, u); assert.equal(o[0].tip, 1); assert.match(C.fmtCarga(o[1]), /≈/); }
  const m = gym(), antes = JSON.stringify(m.eq.mancuernas), t = JSON.stringify(m.eq.maq_jalon.tabla); C.rellenarTipico(m, 'lb'); assert.equal(JSON.stringify(m.eq.mancuernas), antes); if (t !== 'null') assert.equal(JSON.stringify(m.eq.maq_jalon.tabla), t);
});
test('corregir una máquina típica conserva la placa del historial y no repite versión', () => {
  const g = C.gimnasioNuevo('T'); C.rellenarTipico(g, 'kg'); const c = g.eq.maq_jalon, vieja = { k: 'placa', ix: 3, pos: '4', v: 20, u: 'kg', tv: 1, tip: 1 }; C.cambiarUnidadTipica(g, 'lb'); assert.equal(c.tabla.unidad, 'lb'); assert.equal(c.tabla.v, 2);
  C.nuevaTabla(c, { unidad: 'kg', pos: C.serieUniforme(12, 7, 7) }); assert.equal(c.tabla.v, 3); assert.ok(C.mismaCarga(vieja, { k: 'placa', ix: 3, pos: '4', v: 28, u: 'kg', tv: 3 })); assert.ok(C.mismaCarga({ k: 'placa', ix: 3, v: null, u: 'nivel' }, vieja)); assert.ok(!C.mismaCarga(vieja, { ...vieja, ix: 4 })); assert.equal(vieja.v, 20);
});

test('bandas: cuatro dificultades, sin kilos inventados y con progresión propia', () => {
  const g = C.gimnasioNuevo('Casa', 'bandas'), e = ejercicio('curl_banda'), { ops, estado } = C.opciones(e, g); assert.equal(estado, 'ok'); assert.deepEqual(ops.map(o => C.fmtCarga(o, true)), ['Banda ligera', 'Banda media', 'Banda fuerte', 'Banda extra fuerte']); assert.ok(ops.every(o => o.v === null)); assert.deepEqual(C.sinDatos(g), []); assert.equal(C.salto(ops[0], ops[1]), null);
  const c = o => recomendar({ ej: e, ops, estado, perfil: perfil(), rango: [8, 12], previstas: 3, ahora: Date.now(), ...o }), S3 = (ix, r, m = 2) => Array.from({ length: 3 }, () => ({ tipo: 'trabajo', carga: ops[ix], reps: r, margen: m, tecnica: 'buena' })), ex = (d, s) => ({ at: Date.now() - d * 864e5, series: s, previstas: 3 });
  assert.equal(c({}).carga.ix, 0); const una = c({ expos: [ex(3, S3(1, 12))] }); assert.equal(una.accion, 'mantener'); assert.match(una.motivo, /Banda fuerte/); const dos = c({ expos: [ex(7, S3(1, 12)), ex(3, S3(1, 12))] }); assert.equal(dos.accion, 'subir'); assert.equal(dos.carga.ix, 2); assert.equal(c({ expos: [ex(3, S3(3, 12))] }).accion, 'consolidar');
  g.eq.bandas.niveles = [0, 2]; assert.deepEqual(C.opciones(e, g).ops.map(o => o.ix), [0, 2]); g.eq.bandas.niveles = []; assert.deepEqual(C.sinDatos(g), ['bandas']); assert.equal(C.opciones(e, g).estado, 'sin_confirmar');
});
test('solo bandas: los focos principales alcanzan su mínimo', () => {
  const g = C.gimnasioNuevo('Casa', 'bandas'); for (const [f, n] of [['pecho', 4], ['espalda', 4], ['pierna', 4], ['hombros', 3], ['biceps', 3], ['triceps', 3]]) { const p = P.proponer(ctx({ gym: g, foco: f, minutos: 120 })); assert.ok(p.items.length >= n, `${f}: ${p.items.length}`); }
});
test('descanso: corto y biserie ahorran tiempo sin quitar ejercicios ni series', () => {
  const g = C.gimnasioNuevo('T', 'completo'); C.rellenarTipico(g, 'kg');
  for (const f of ['pecho', 'espalda', 'pierna', 'torso', 'brazos']) for (const minutos of [60, 100]) {
    const [a, b, c] = ['normal', 'corto', 'biserie'].map(ritmo => P.proponer(ctx({ gym: g, foco: f, minutos, ritmo }))), k = p => p.items.map(i => i.ejId).sort().join();
    assert.equal(k(a), k(b)); assert.equal(k(a), k(c)); assert.ok(b.estMin < a.estMin && c.estMin < b.estMin, `${f}: ${a.estMin} ${b.estMin} ${c.estMin}`);
    if (a.cabe) for (const q of [b, c]) assert.equal(q.items.reduce((s, i) => s + i.series, 0), a.items.reduce((s, i) => s + i.series, 0)); assert.ok(b.items.every(i => i.descanso >= 60 && i.descanso <= 90)); assert.ok(a.items.every(i => !i.par && !i.ritmo)); }
});
test('biseries: músculos opuestos primero, parejas de dos y tiempo por vuelta', () => {
  const g = C.gimnasioNuevo('T', 'completo'); C.rellenarTipico(g, 'kg'); const gr = u => u.map(i => ejercicio(i.ejId).grupo).sort().join();
  assert.ok(P.unidades(P.proponer(ctx({ gym: g, foco: 'torso', minutos: 100, ritmo: 'biserie' })).items).every(u => gr(u) === 'espalda,pecho')); const br = P.unidades(P.proponer(ctx({ gym: g, foco: 'brazos', minutos: 100, ritmo: 'biserie' })).items); assert.ok(br.every(u => gr(u) === 'biceps,triceps'));
  const it = (ejId, series, descanso) => ({ ejId, series, descanso, rango: [10, 10], grupo: 'x', par: 'b1', ritmo: 'biserie' }), A = it('curl_mancuernas', 3, 60), B = it('elevacion_lateral', 3, 90);
  assert.equal(P.minutos([A, B], perfil(), 1, false), Math.round((6 * 40 + 3 * CFG.cambioBiserie + 2 * 90) / 60)); const tres = P.emparejar([A, B, { ...A, ejId: 'pajaro' }], perfil(), g); assert.equal(P.unidades(tres).length, 2); assert.equal(tres.filter(i => i.par).length, 2);
  assert.ok(P.proponer(ctx({ foco: 'pecho', ritmo: 'biserie', minutos: 60 })).notas.some(n => /repite músculo/.test(n)));
});
test('descanso: si no cabe, ofrece descansar menos antes que quitar algo; el recorte trata la biserie completa', () => {
  const p = P.proponer(ctx({ foco: 'espalda', minutos: 30 })); assert.ok(!p.cabe); for (const o of p.opciones.filter(o => o.id === 'ritmo')) assert.ok(P.proponer(ctx({ foco: 'espalda', minutos: 30, ritmo: o.ritmo })).cabe); assert.ok(p.opciones.some(o => o.ritmo === 'biserie'));
  const q = P.proponer(ctx({ foco: 'pecho', minutos: 90, ritmo: 'biserie' })), r = P.recortar(q.items, 14, perfil()); assert.ok(r.quedan.length && r.fuera.length); assert.equal(r.quedan.length + r.fuera.length, q.items.length);
});
test('motor: pocas repeticiones con descanso corto no bajan el peso del día normal; lo contrario no exige más', () => {
  const x = { ...expo(ses3(par(20), 5, 1)), ritmo: 'biserie' }; assert.equal(rec({ expos: [x] }).accion, 'comprobar'); assert.equal(rec({ expos: [x] }).carga.v, 20); assert.equal(rec({ expos: [x], ritmo: 'biserie' }).accion, 'reducir');
  const y = { ...expo(ses3(par(20), 9, 2)), ritmo: null }; assert.equal(rec({ expos: [y] }).reps, 10); const c = rec({ expos: [y], ritmo: 'corto' }); assert.equal(c.reps, 9); assert.match(c.motivo, /descansas menos/);
});
test('biserie en sesión: pareja pendiente y datos que sobreviven al respaldo', () => {
  const g = gym(), pf = perfil(), prop = P.proponer(ctx({ perfil: pf, gym: g, foco: 'pecho', minutos: 90, ritmo: 'biserie' })), s = D.sesionNueva({ perfil: pf, gym: g, prop, minutos: 90, ahora: AH }), [a, b] = s.ejercicios; assert.equal(a.par, b.par); assert.equal(D.parejaDe(s, a), b); assert.equal(a.ritmo, 'biserie');
  for (let i = 0; i < b.previstas; i++) D.ponerSerie(s, b.id, ser(par(8), 10)); assert.equal(D.parejaDe(s, a), null); a.estado = 'omitida'; assert.equal(D.parejaDe(s, b), null);
});
test('mat: ejercicios nuevos solo si hay mat; con bandas suma opciones sin anclaje', () => {
  const con = C.gimnasioNuevo('Casa', 'bandas'), ids = g => P.candidatos('abdomen', ctx({ gym: g })).map(e => e.id), sin = structuredClone(con); assert.ok(con.eq.mat.hay); sin.eq.mat.hay = false;
  assert.ok(ids(con).includes('dead_bug_banda') && ids(con).includes('bicicleta')); assert.ok(!ids(sin).some(i => ejercicio(i).eq.flat().includes('mat'))); assert.equal(EJERCICIOS.filter(e => e.eq.includes('mat') && e.carga === 'bw').length, 9); assert.equal(EJERCICIOS.filter(e => e.eq.includes('mat') && e.carga === 'banda').length, 10); assert.equal(EJERCICIOS.filter(e => e.carga === 'banda').length, 37);
  assert.ok(C.gimnasioNuevo('x', 'multi').eq.mancuernas && C.gimnasioNuevo('x', 'completo').eq.mancuernas);
});

// ---------- Etapa 1: el peso correcto ----------
const GT = (u = 'kg') => { const g = C.gimnasioNuevo('A', 'completo'); C.rellenarTipico(g, u); return g; };
/** Persona ficticia que puede hacer 10 repeticiones con L (Epley) y acepta todo lo que se le propone. */
const puede = (v, L) => v ? Math.max(0, Math.min(60, Math.floor(30 * (L * 4 / 3 / v - 1)))) : 60;
function sesionDe(e, ops, L, expos, at, o = {}) {
  const hoy = []; for (let i = 0; i < 14 && hoy.filter(s => s.tipo === 'trabajo').length < 3; i++) { const r = recomendar({ ej: e, ops, estado: 'ok', perfil: { nivel: 'intermedio' }, rango: P.rangoDe(e, {}), previstas: 3, expos, hoy, energia: 'normal', ahora: at, ...o }), mx = puede(r.carga.v, L), reps = Math.min(r.reps, mx), m = mx - reps; hoy.push({ tipo: r.tipo, carga: r.carga, reps, real: m, margen: r.tipo === 'aprox' && m >= 5 ? m >= 10 ? 10 : 5 : Math.min(3, m), tecnica: 'buena' }); }
  return { at, series: hoy, previstas: 3 };
}
test('calibración: seis ejercicios llegan a margen de 2 o menos a más tardar en la segunda sesión, sin series de menos de 6', () => {
  const g = GT(); for (const [id, L] of [['jalon', 55], ['press_maquina', 50], ['press_banca_mancuernas', 22], ['curl_mancuernas', 13], ['remo_barra', 60], ['prensa', 120]]) {
    const e = ejercicio(id), { ops } = C.opciones(e, g), expos = []; for (let k = 0; k < 2; k++) expos.push(sesionDe(e, ops, L, expos, AH + k * 7 * DIA)); const T = expos.map(x => x.series.filter(s => s.tipo === 'trabajo'));
    assert.ok(T.some(t => t.at(-1).real <= 2), `${id}: ${JSON.stringify(T.map(t => t.map(s => [s.carga.v, s.reps, s.real])))}`); assert.ok(expos.flatMap(x => x.series).every(s => s.reps >= 6), id); }
});
test('si todas las series sobraron, la siguiente sesión vuelve a buscar en vez de repetir', () => {
  const o = [10, 12, 14, 16, 18, 20, 22].map(par), r = rec({ ops: o, expos: [expo(ses3(par(14), 10, 3))] }); assert.equal(r.accion, 'subir'); assert.equal(r.carga.v, 16); assert.equal(r.tipo, 'aprox'); assert.equal(rec({ ops: o, expos: [expo(ses3(par(14), 10, 2))] }).accion, 'mantener'); assert.equal(rec({ ops: o, expos: [expo(ses3(par(14), 10, 3))], energia: 'baja' }).accion, 'mantener');
});
test('vuelta tras una pausa: baja según la duración y ese día no supera lo anterior', () => {
  const o = [8, 10, 12, 14, 16, 18, 20, 22, 24].map(par), en = d => rec({ ops: o, expos: [expo(ses3(par(20), 10), d)] }).carga.v; assert.deepEqual([22, 60, 200].map(en), [18, 16, 14]);
  const e = ejercicio('press_inclinado_mancuernas'), { ops: O } = C.opciones(e, GT()), antes = { at: AH - 49 * DIA, series: ses3(par(12), 10), previstas: 3 }, s = sesionDe(e, O, 30, [antes], AH); assert.ok(s.series.every(q => q.carga.v <= 12), JSON.stringify(s.series.map(q => q.carga.v)));
  assert.equal(rec({ ops: o, expos: [expo(ses3(par(20), 10), 60)], hueco: 4 }).carga.v, 18); assert.equal(D.mayorHueco([{ id: 'a', inicio: AH - 9 * DIA, ejercicios: [{ series: ses3(par(8), 8) }] }], AH - 60 * DIA, AH), 51);
  const m = C.opciones(ejercicio('jalon'), gym()).ops, r = d => recomendar({ ej: ejercicio('jalon'), ops: m, perfil: { nivel: 'intermedio' }, rango: [8, 12], expos: [expo(ses3(m[6], 10), d)], ahora: AH }); assert.equal(r(30).carga.pos, '6'); assert.equal(r(120).carga.pos, '4'); assert.doesNotMatch(r(120).motivo, /kg|%/);
});
test('otro gimnasio: parte de lo conocido, sin decir «Primera vez» ni mezclar récords', () => {
  const A = GT(), B = GT(), pf = perfil(), s = D.sesionNueva({ perfil: pf, gym: A, prop: P.proponer(ctx({ gym: A, foco: 'espalda', minutos: 90 })), minutos: 90, ahora: AH - 5 * DIA }), x = s.ejercicios.find(q => q.ejId === 'jalon') || s.ejercicios[0], e = ejercicio(x.ejId), oA = C.opciones(e, A).ops, oB = C.opciones(e, B).ops, c = oA[9]; for (let i = 0; i < 3; i++) D.ponerSerie(s, x.id, ser(c, 10));
  const k = C.clave(e, B); assert.notEqual(k, x.clave); assert.equal(D.exposiciones([s], k).length, 0); const R = D.referenciaOtro([s], x.ejId, k), r = recomendar({ ej: e, ops: oB, estado: 'ok', perfil: pf, rango: [8, 12], expos: [], referencia: R, ahora: AH }); assert.match(r.motivo, /^En A hacías/); assert.doesNotMatch(r.motivo, /Primera vez/); assert.ok(r.carga.v <= c.v * .7 + .01 && r.carga.v >= c.v * .5); assert.equal(r.tipo, 'aprox');
  const lb = [25, 30, 35, 40, 45, 50].map(v => ({ k: 'par', v, u: 'lb' })), q = rec({ ops: lb, referencia: { carga: par(20), reps: 10, at: AH - 3 * DIA, lugar: 'A', libre: true } }); assert.equal(q.carga.v, 40); const m = C.opciones(ejercicio('jalon'), gym()).ops, z = recomendar({ ej: ejercicio('jalon'), ops: m, perfil: pf, rango: [8, 12], referencia: { carga: c, reps: 10, at: AH - DIA, lugar: 'A' }, ahora: AH }); assert.equal(z.carga.ix, 1); assert.match(z.motivo, /puede pesar distinto/);
});
test('hacer menos series no es rendir menos', () => {
  const e = n => Array.from({ length: n }, () => ser(par(20), 10)); assert.notEqual(rec({ expos: [{ ...expo(e(5), 9), previstas: 5 }, { ...expo(e(4), 6), previstas: 4 }, expo([ser(par(20), 11), ser(par(20), 10), ser(par(20), 10)], 3)] }).accion, 'revisar');
});
test('tiempo: las pruebas se suman la primera vez y no alargan las estimaciones siguientes', () => {
  const g = GT(), pf = perfil(), c = o => ctx({ gym: g, perfil: pf, foco: 'espalda', minutos: 60, ...o }), a = P.proponer(c({})); assert.ok(a.pruebasMin >= 8 && a.cabe && a.notas.some(n => /encontrar tus pesos/.test(n)));
  const mk = d => { const s = D.sesionNueva({ perfil: pf, gym: g, prop: { ...a, items: P.sinPruebas(a.items), estMin: a.completoMin }, minutos: 60, ahora: AH - d * DIA }); for (const x of s.ejercicios) { for (let i = 0; i < 5; i++) D.ponerSerie(s, x.id, ser(par(8), 8, 3, { tipo: 'aprox' })); for (let i = 0; i < x.previstas; i++) D.ponerSerie(s, x.id, ser(par(8), 10)); } D.cerrarSesion(s, s.inicio + (a.completoMin + 4 * 4 * 77 / 60) * 6e4); return s; };
  const f = P.factorTiempo([mk(9), mk(5)]); assert.ok(Math.abs(f - 1) < .06, f); assert.equal(P.proponer(c({ sesiones: [mk(9)] })).items.filter(i => i.ap > 1).length, 0);
});
test('ayer es ayer aunque hayan pasado 11 horas; tras una pausa no hay series extra', () => {
  assert.equal(P.diasEntre(new Date(2026, 9, 5, 20), new Date(2026, 9, 6, 7)), 1); const g = GT(), s = d => { const z = D.sesionNueva({ perfil: perfil(), gym: g, prop: P.proponer(ctx({ gym: g, minutos: 90 })), minutos: 90, ahora: AH - d * DIA }); z.ejercicios.forEach(x => [1, 2, 3].forEach(() => D.ponerSerie(z, x.id, ser(par(10), 10)))); return z; };
  const p = P.proponer(ctx({ gym: g, minutos: 90, sesiones: [s(43)] })); assert.equal(p.regreso.dias, 43); assert.ok(p.items.every(i => i.series === 3)); assert.ok(P.proponer(ctx({ gym: g, minutos: 90, sesiones: [s(9)] })).items.some(i => i.series > 3)); assert.equal(P.vuelta([s(50), s(3)], AH).hoy, false);
});

// ---------- La semana ----------
const LUN = new Date(2026, 5, 1, 18).getTime();
/** Semanas simuladas: acepta siempre lo sugerido y registra todas las series. */
function semanas(n, dias, minutos, ritmo, salta = () => false) {
  const g = C.gimnasioNuevo('S', 'completo'); C.rellenarTipico(g, 'kg'); const p = perfil({ dias: dias.length, gymId: g.id }), L = [];
  for (let w = 0; w < n; w++) for (const d of dias) {
    if (salta(w, d)) continue; const ahora = LUN + (w * 7 + d) * DIA, c = { perfil: p, gym: g, sesiones: L, ahora, minutos, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ritmo }, q = P.proponer({ ...c, foco: P.sugerirFoco({ ...c, foco: null }).foco });
    for (const k of new Set(q.items.map(i => i.grupo))) { const e = q.items.filter(i => i.grupo === k).length; assert.ok(e >= (['pecho', 'espalda', 'piernas'].includes(k) ? 4 : 3), `${k}: ${e} ejercicios`); }
    const s = D.sesionNueva({ perfil: p, gym: g, prop: q, minutos, ahora }); for (const x of s.ejercicios) for (let i = 0; i < x.previstas; i++) D.ponerSerie(s, x.id, ser(una(20), 10, 2, { at: ahora })); D.cerrarSesion(s, ahora + (q.completoMin - s.ejercicios.filter(x => ejercicio(x.ejId).comp).length * 77 / 60) * 6e4); // sin series de aproximación
     L.push(s);
  }
  return { L, g, p };
}
const MUSCULOS = ['pecho', 'espalda', 'cuadriceps', 'isquios', 'gluteos', 'hombros', 'biceps', 'triceps', 'pantorrillas', 'abdomen'];
const maxHueco = L => Object.fromEntries(MUSCULOS.map(m => { const t = L.filter(s => s.ejercicios.some(x => x.grupo === m || ejercicio(x.ejId).sub === m)).map(s => s.inicio), q = [L[0].inicio, ...t, L.at(-1).inicio]; return [m, t.length ? Math.round(Math.max(...q.slice(1).map((x, i) => (x - q[i]) / DIA))) : Infinity]; }));

test('12 semanas de 3 días: con biseries en 75 min ningún músculo pasa de 7 días; con menos tiempo, tampoco una vez conocidos los pesos', () => {
  const h = maxHueco(semanas(12, [0, 2, 4], 75, 'biserie').L); for (const k of MUSCULOS) assert.ok(h[k] <= 7, `75 biserie: ${k} ${h[k]} días`);
  for (const [m, r] of [[60, 'biserie'], [75, 'corto']]) { const { L } = semanas(12, [0, 2, 4], m, r), a = maxHueco(L), d = maxHueco(L.filter(s => s.inicio >= LUN + 14 * DIA)); for (const k of MUSCULOS) { assert.ok(d[k] <= 7, `${m} ${r} desde la semana 3: ${k} ${d[k]}`); assert.ok(a[k] <= 14, `${m} ${r}: ${k} ${a[k]}`); } }
  const n = maxHueco(semanas(12, [0, 2, 4], 60, 'normal').L); for (const k of MUSCULOS) assert.ok(n[k] <= 16, `normal: ${k} ${n[k]}`);
});
test('primera semana: se juntan músculos solo si caben con las pruebas; uno solo pasa a lo más un 30 %', () => {
  for (const [m, r] of [[45, 'normal'], [60, 'normal'], [60, 'biserie'], [75, 'corto']]) for (const s of semanas(1, [0, 2, 4], m, r).L) assert.ok(s.plan.estMin <= m * (FOCOS[s.plan.foco].g.length > 1 ? 1.16 : 1.3), `${m} ${r}: ${s.plan.foco} ${s.plan.estMin}`);
});
test('al volver de una pausa larga la sesión también cabe, y no junta más de dos músculos', () => {
  for (const [m, r] of [[45, 'normal'], [60, 'normal'], [60, 'biserie']]) { const { L, g, p } = semanas(2, [0, 2, 4], m, r), c = { perfil: p, gym: g, sesiones: L, ahora: LUN + 60 * DIA, minutos: m, foco: null, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ritmo: r }, f = P.sugerirFoco(c).foco, q = P.proponer({ ...c, foco: f }); assert.ok(q.estMin <= m * 1.3, `${m} ${r}: ${f} ${q.estMin}`); assert.ok(FOCOS[f].g.length <= 2); }
});
test('con poco tiempo no se repite siempre lo mismo, y se avisa de lo que nunca entraría completo', () => {
  for (const [m, r] of [[20, 'normal'], [30, 'normal'], [30, 'corto'], [45, 'normal'], [45, 'biserie']]) { const f = semanas(4, [0, 2, 4], m, r).L.map(s => s.plan.foco); assert.ok(f.every((x, i) => !i || x !== f[i - 1]), `${m} ${r}: ${f}`); assert.ok(new Set(f).size >= 3); }
  const { L, g, p } = semanas(3, [0, 2, 4], 30, 'normal'), c = { perfil: p, gym: g, sesiones: L, ahora: LUN + 21 * DIA, minutos: 30, foco: null, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ritmo: 'normal' }, q = P.planSemana(c); assert.deepEqual(q.nunca.slice(0, 3), ['pecho', 'espalda', 'piernas']); const k = P.mejorarSemana(c, 'nunca'); assert.equal(k.minutos, 30); assert.deepEqual(P.planSemana({ ...c, ...k }).nunca, []);
  const f = semanas(1, [0], 45, 'normal').L[0].plan.foco; assert.ok(FOCOS[f].g.some(x => ['pecho', 'espalda', 'piernas'].includes(x)), 'la primera sesión no empieza por un músculo pequeño');
});
test('cuando el tiempo no alcanza, la semana lo dice y propone un cambio que sí lo resuelve', () => {
  const { L, g, p } = semanas(3, [0, 2, 4], 60, 'normal'), c = { perfil: p, gym: g, sesiones: L, ahora: LUN + 21 * DIA, minutos: 60, foco: null, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ritmo: 'normal' };
  assert.ok(P.planSemana(c).esperan.length); const m = P.mejorarSemana(c); assert.ok(m); assert.deepEqual(P.planSemana({ ...c, ...m }).esperan, []); assert.ok(FOCOS.completo && !FOCOS.completo.aparte && !FOCOS.torso.aparte);
});
test('faltar un miércoles reacomoda la semana; entrenar cuando toca no', () => {
  const f = salta => { const { L, g, p } = semanas(3, [0, 2, 4], 60, 'biserie', salta); return P.planSemana({ perfil: p, gym: g, sesiones: L.filter(s => s.inicio < LUN + 18 * DIA), ahora: LUN + 18 * DIA, minutos: 60, foco: null, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto', ritmo: 'biserie' }); };
  assert.equal(f(() => false).movida, false); const q = f((w, d) => w === 2 && d === 2); assert.equal(q.movida, true); assert.equal(q.sin, 4); assert.ok(q.sig[1]);
});
test('mapa: cuenta la semana de lunes a domingo, con indirectas a la mitad, y el nivel sale del mismo número', () => {
  const { L, p } = semanas(2, [0, 2, 4], 60, 'biserie'), de = P.lunesDe(LUN + 10 * DIA), { v } = P.volumenSemana(L, LUN + 11 * DIA, p, de, P.lunesDe(LUN + 10 * DIA, 1)), mano = {};
  assert.equal(new Date(de).getDay(), 1); assert.equal(new Date(P.lunesDe(new Date(2026, 5, 7, 23).getTime())).getDate(), 1);
  for (const s of L.filter(s => s.inicio >= de)) for (const x of s.ejercicios) { const e = ejercicio(x.ejId); for (const q of x.series) { mano[e.grupo] = (mano[e.grupo] || 0) + 1; if (e.sub && e.sub !== e.grupo) mano[e.sub] = (mano[e.sub] || 0) + 1; for (const z of new Set(e.sec)) if (!['cuadriceps', 'isquios', 'gluteos'].includes(z) || z !== e.sub) mano[z] = (mano[z] || 0) + CFG.factorIndirecto; void q; } }
  for (const m of ['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'cuadriceps', 'isquios', 'gluteos', 'pantorrillas', 'abdomen']) assert.equal(v[m] || 0, mano[m] || 0, m);
  assert.deepEqual([0, 4, 10, 25].map(n => nivelDe('pecho', n)), [0, 1, 2, 3]); assert.equal(nivelDe('gluteos', metaDe('gluteos')), 2);
});

// ---------- Estancamiento y comparación ----------
const iguales5 = (m, c = 20, r = 9, o) => [15, 12, 9, 6, 3].map(d => expo(ses3(par(c), r, m, o), d));
test('cinco sesiones iguales de 20 × 9 generan una propuesta concreta, según lo que sobraba', () => {
  const a = rec({ expos: iguales5(1) }); assert.equal(a.accion, 'estancado'); assert.equal(a.plan, 'bajar'); assert.deepEqual(a.carga, par(18)); assert.ok(a.reps > 9 && a.reps <= 12); assert.match(a.motivo, /5 sesiones con 20 kg.*Baja a 18 kg.*vuelves a 20 kg/);
  const b = rec({ expos: iguales5(2) }); assert.equal(b.accion, 'estancado'); assert.deepEqual(b.carga, par(22)); assert.ok(b.reps >= 6);
  const c = rec({ expos: iguales5(2), ops: [18, 20, 30].map(par) }); assert.equal(c.plan, 'exprimir'); assert.deepEqual(c.carga, par(20)); assert.equal(c.reps, 11);
  const d = rec({ expos: iguales5(0), ops: [20, 22].map(par) }); assert.equal(d.plan, 'descansar'); assert.ok(d.descansoExtra); assert.deepEqual(d.carga, par(20));
  assert.notEqual(rec({ expos: iguales5(1).slice(1) }).accion, 'estancado');
});
test('no se propone de más: tras mejorar, tras una pausa, tras rechazarlo o si ya se bajó', () => {
  const m = iguales5(1); m[4] = expo([ser(par(20), 10, 1), ser(par(20), 9, 1), ser(par(20), 9, 1)], 3); assert.notEqual(rec({ expos: m }).accion, 'estancado'); assert.equal(sinMejorar(m), 1);
  const p = iguales5(1); p.slice(0, 2).forEach(x => { x.at -= 40 * DIA; }); assert.equal(sinMejorar(p), 3);
  const n = iguales5(1); n[4].series[0].accion = 'estancado'; n[4].series[0].decision = 'mantener'; assert.notEqual(rec({ expos: n }).accion, 'estancado');
  const v = [...iguales5(1).map(x => ({ ...x, at: x.at - 3 * DIA })), expo(ses3(par(18), 12, 1), 3)], r = rec({ expos: v }); assert.equal(r.accion, 'subir'); assert.deepEqual(r.carga, par(20)); assert.equal(r.reps, 9);
});
test('comparar dos sesiones: carga, repeticiones en las mismas series, margen o igual', () => {
  assert.deepEqual([cambioDe(ses3(par(20), 9), ses3(par(22), 8)), cambioDe(ses3(par(20), 9), ses3(par(20), 10)), cambioDe(ses3(par(20), 9, 0), ses3(par(20), 9, 2)), cambioDe(ses3(par(20), 9), ses3(par(20), 9)), cambioDe(ses3(par(20), 9), ses3(par(18), 12))].map(c => [c.tipo, c.signo]), [['carga', 1], ['reps', 1], ['margen', 1], ['igual', 0], ['carga', -1]]);
  assert.equal(cambioDe([...ses3(par(20), 9), ser(par(20), 9)], ses3(par(20), 9)).signo, 0); assert.equal(cambioDe([], ses3(par(20), 9)), null);
});
