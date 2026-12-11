// Pruebas del ejecutor en SIMULACIÓN: D1 se imita con SQLite local, la cola y el modelo son dobles de prueba.
// Ejecutar: node --test nube/pruebas/   (no despliega ni llama a Cloudflare)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker, { procesar, conciliar, MODELO } from '../src/worker.js';

const esquema = readFileSync(new URL('../esquema.sql', import.meta.url), 'utf8');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const TOK = { alfa: 'token-ficticio-del-proyecto-alfa-0001', beta: 'token-ficticio-del-proyecto-beta-0002' };

function d1(db) {                                    // imitación mínima de la API de D1
  const st = (sql, args = []) => ({
    bind: (...a) => st(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => st(sql) };
}

function entorno(extra = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(esquema);
  for (const [p, t] of Object.entries(TOK)) db.prepare('INSERT INTO credenciales(huella, proyecto) VALUES(?,?)').run(sha(t), p);
  const env = { DB: d1(db), db, MODO: 'vivo', reloj: Date.parse('2026-12-11T12:00:00Z'), cola: [], llamadasIA: 0, colaCaida: false,
    RELOJ() { return env.reloj; },
    COLA: { async send(m) { if (env.colaCaida) throw new Error('cola no disponible'); env.cola.push(m); } },
    AI: { async run(modelo, cuerpo) { env.llamadasIA++; assert.equal(modelo, MODELO); return env.ia ? env.ia(cuerpo) : { response: '{"resumen":"resumen ficticio"}' }; } },
    ...extra };
  return env;
}

const pedir = (env, metodo, ruta, proyecto, cuerpo) => worker.fetch(new Request('https://ejecutor.test' + ruta, {
  method: metodo, headers: proyecto ? { authorization: 'Bearer ' + TOK[proyecto] } : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined }), env)
  .then(async (r) => ({ estado: r.status, ...(await r.json()) }));
const nuevo = (env, cid = 'cliente-0001', extra = {}) => pedir(env, 'POST', '/v1/trabajos', 'alfa',
  { cliente_id: cid, tarea: 'resumir', texto: 'Nota ficticia del comité.', clasificacion: 'sintetico', ...extra });
const entregar = async (env) => { const m = env.cola.splice(0); const lote = { messages: m.map((b) => ({ body: b, ack() {}, retry() { env.cola.push(b); } })) }; await worker.queue(lote, env); };

test('crea, procesa una vez y deja el resultado pendiente de revisión', async () => {
  const env = entorno();
  const a = await nuevo(env);
  assert.equal(a.estado, 'en_cola'); assert.deepEqual(env.cola, [{ id: a.trabajo }]);       // a la cola solo va el id
  await entregar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  assert.equal(v.estado, 'listo'); assert.equal(v.revision, 'pendiente'); assert.equal(v.resultado.salida.resumen, 'resumen ficticio');
  assert.equal(env.db.prepare('SELECT texto FROM trabajos').get().texto, null);             // el texto no se retiene al terminar
});

test('reenvío con el mismo cliente_id devuelve el mismo trabajo; contenido distinto se rechaza', async () => {
  const env = entorno();
  const a = await nuevo(env), b = await nuevo(env);
  assert.equal(b.trabajo, a.trabajo); assert.equal(b.duplicado, true); assert.equal(env.cola.length, 1);
  assert.equal((await nuevo(env, 'cliente-0001', { texto: 'Otro contenido' })).estado, 409);
});

test('entrega duplicada del mensaje: se procesa una sola vez', async () => {
  const env = entorno();
  const a = await nuevo(env);
  env.cola.push({ id: a.trabajo }, { id: a.trabajo });                                      // la cola entrega "al menos una vez"
  await entregar(env);
  assert.equal(env.llamadasIA, 1);
  assert.equal(await procesar(env, a.trabajo), 'omitido');
});

test('cierre de sesión y reapertura: se recupera el mismo estado; otro proyecto no lo ve', async () => {
  const env = entorno();
  const a = await nuevo(env); await entregar(env);
  const otraSesion = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');           // solo hace falta el id y la credencial
  assert.equal(otraSesion.estado, 'listo');
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'beta')).estado, 404);
  assert.equal((await pedir(env, 'POST', '/v1/trabajos/' + a.trabajo + '/cancelar', 'beta')).estado, 404);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo)).estado, 401);
  const b = await pedir(env, 'POST', '/v1/trabajos', 'beta', { cliente_id: 'cliente-0001', tarea: 'resumir', texto: 'Nota de beta', clasificacion: 'sintetico' });
  assert.notEqual(b.trabajo, a.trabajo);                                                     // mismo cliente_id en otro proyecto: trabajo aparte
});

test('cancelar antes impide la ejecución; cancelar durante descarta el resultado', async () => {
  const env = entorno();
  const a = await nuevo(env);
  assert.equal((await pedir(env, 'POST', '/v1/trabajos/' + a.trabajo + '/cancelar', 'alfa')).estado, 'cancelado');
  await entregar(env); assert.equal(env.llamadasIA, 0);
  const b = await nuevo(env, 'cliente-0002');
  env.ia = async () => { const c = await pedir(env, 'POST', '/v1/trabajos/' + b.trabajo + '/cancelar', 'alfa');
    assert.equal(c.estado, 'cancelando'); assert.match(c.aviso, /no se puede detener/); return { response: '{"resumen":"x"}' }; };
  await entregar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + b.trabajo, 'alfa');
  assert.equal(v.estado, 'cancelado'); assert.equal(v.resultado, null);
});

test('trabajo registrado sin encolar: la conciliación lo recoge', async () => {
  const env = entorno({ colaCaida: true });
  const a = await nuevo(env);
  assert.equal(a.estado, 'registrado'); assert.equal(env.cola.length, 0);
  env.colaCaida = false; env.reloj += 120_000;
  assert.equal(await conciliar(env), 1); await entregar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'listo');
});

test('modelo retirado (5028 / 410): la ruta se deshabilita y no se reintenta', async () => {
  const env = entorno({ ia: async () => { throw new Error('5028: Model deprecated (410)'); } });
  const a = await nuevo(env); await entregar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'bloqueado');
  const b = await nuevo(env, 'cliente-0002'); await entregar(env);
  assert.equal(env.llamadasIA, 1);                                                           // el segundo ni siquiera llama
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + b.trabajo, 'alfa')).estado, 'bloqueado');
});

test('cuota gratuita agotada: espera al reinicio y se reanuda sin duplicar', async () => {
  const env = entorno({ ia: async () => { throw new Error('3036: you have used up your daily free allocation of 10,000 neurons'); } });
  const a = await nuevo(env); await entregar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  assert.equal(v.estado, 'en_espera'); assert.ok(v.reanudar_en > env.reloj / 1000);
  assert.equal(await conciliar(env), 0);                                                     // antes del reinicio no se mueve
  env.reloj = (v.reanudar_en + 5) * 1000; env.ia = null;
  assert.equal(await conciliar(env), 1); await entregar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'listo');
});

test('tope diario propio y respuesta vacía', async () => {
  const env = entorno({ MAX_LLAMADAS_DIA: '1' });
  const a = await nuevo(env), b = await nuevo(env, 'cliente-0002'); await entregar(env);
  assert.equal(env.llamadasIA, 1);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + b.trabajo, 'alfa')).estado, 'en_espera');
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'listo');
  const e2 = entorno({ ia: async () => ({ response: '   ' }) });
  const c = await nuevo(e2); await entregar(e2);
  assert.equal((await pedir(e2, 'GET', '/v1/trabajos/' + c.trabajo, 'alfa')).estado, 'fallido');   // vacío no es éxito
});

test('consumidor caído a mitad: la concesión vence y se retoma una sola vez', async () => {
  const env = entorno();
  const a = await nuevo(env); env.cola.length = 0;
  env.db.prepare("UPDATE trabajos SET estado='en_curso', concesion=?, intentos=1 WHERE id=?").run(env.reloj / 1000 + 900, a.trabajo);
  assert.equal(await procesar(env, a.trabajo), 'omitido');                                   // concesión vigente: nadie más lo toma
  env.reloj += 1_000_000;
  assert.equal(await conciliar(env), 1); await entregar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  assert.equal(v.estado, 'listo'); assert.equal(v.intentos, 2); assert.equal(env.llamadasIA, 1);
});

test('modo simulación, datos no declarados como sintéticos y vencimiento', async () => {
  const env = entorno({ MODO: 'simulacion' });
  const a = await nuevo(env); await entregar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'simulado'); assert.equal(env.llamadasIA, 0);
  assert.equal((await nuevo(env, 'cliente-0002', { clasificacion: 'interno' })).estado, 403);
  assert.equal((await nuevo(env, 'cliente-0003', { tarea: 'ejecutar' })).estado, 400);
  const e2 = entorno();
  const b = await nuevo(e2, 'cliente-0004', { vence_horas: 1 }); e2.cola.length = 0;
  e2.reloj += 2 * 3600_000; await conciliar(e2);
  assert.equal((await pedir(e2, 'GET', '/v1/trabajos/' + b.trabajo, 'alfa')).estado, 'vencido');
});

// ---- Regresiones de la revisión independiente del 2026-12-11 ----
test('cancelar con el ejecutor muerto no deja el trabajo atascado en cancelando', async () => {
  const env = entorno();
  const a = await nuevo(env); env.cola.length = 0;
  env.db.prepare("UPDATE trabajos SET estado='en_curso', concesion=?, intentos=1 WHERE id=?").run(env.reloj / 1000 + 900, a.trabajo);
  assert.equal((await pedir(env, 'POST', '/v1/trabajos/' + a.trabajo + '/cancelar', 'alfa')).estado, 'cancelando');
  await conciliar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'cancelando');   // la concesión sigue vigente
  env.reloj += 1_000_000; await conciliar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'cancelado');
  assert.equal(env.db.prepare('SELECT texto FROM trabajos WHERE id=?').get(a.trabajo).texto, null);
});

test('mensaje entregado antes de marcar en_cola: un trabajo en espera se toma igual', async () => {
  const env = entorno({ ia: async () => { throw new Error('3036: daily free allocation'); } });
  const a = await nuevo(env); await entregar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  env.reloj = (v.reanudar_en + 5) * 1000; env.ia = null;
  assert.equal(await procesar(env, a.trabajo), 'listo');                                     // llega el mensaje con el estado aún en_espera
});

test('el vencimiento no convierte un trabajo terminado en vencido', async () => {
  const env = entorno();
  const a = await nuevo(env); await entregar(env);
  env.reloj += 80 * 3600_000; await conciliar(env);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  assert.equal(v.estado, 'listo'); assert.equal(v.resultado, null); assert.equal(v.revision, 'purgado');
});

test('esperar por cuota no consume intentos', async () => {
  const env = entorno({ ia: async () => { throw new Error('3036: daily free allocation'); } });
  const a = await nuevo(env, 'cliente-0001', { vence_horas: 400 });
  for (let d = 0; d < 5; d++) {
    await entregar(env);
    const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
    assert.equal(v.estado, 'en_espera'); assert.equal(v.intentos, 0);
    env.reloj = (v.reanudar_en + 5) * 1000; await conciliar(env);
  }
  env.ia = null; await entregar(env);
  assert.equal((await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa')).estado, 'listo');
});

test('una segunda ejecución tardía no puede cerrar el trabajo de otra', async () => {
  const env = entorno();
  const a = await nuevo(env); env.cola.length = 0;
  let segunda;
  env.ia = async () => {                                                                     // la primera inferencia tarda más que su concesión
    if (!segunda) { env.reloj += 1_000_000; env.ia2 = true; segunda = procesar(env, a.trabajo); await segunda; return { response: '{"resumen":"primera, tardía"}' }; }
    return { response: '{"resumen":"segunda"}' };
  };
  await procesar(env, a.trabajo);
  const v = await pedir(env, 'GET', '/v1/trabajos/' + a.trabajo, 'alfa');
  assert.equal(v.estado, 'listo'); assert.equal(v.resultado.salida.resumen, 'segunda');      // la tardía no pisa el resultado
});

test('cliente_id que no es texto se rechaza sin error interno', async () => {
  const env = entorno();
  assert.equal((await nuevo(env, ['cliente-0001'])).estado, 400);
});
