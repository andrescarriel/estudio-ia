// Genera 15 sesiones sintéticas con el mismo motor de la app. No contiene datos de personas reales.
import { writeFileSync } from 'node:fs'; import { gimnasioNuevo, nuevaTabla, posicionesSinKg, opciones, mismaCarga, orden } from '../src/cargas.js';
import { ejercicio } from '../src/catalogo.js'; import { proponer } from '../src/plan.js'; import { recomendar } from '../src/motor.js'; import * as D from '../src/datos.js';
const DIA = 864e5, T0 = Date.UTC(2026, 4, 4, 23), g = gimnasioNuevo('Gimnasio de demostración'); g.id = 'gym-demo'; g.updatedAt = T0;
g.eq.mancuernas = { hay: true, confirmadas: true, unidad: 'kg', pesos: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36].map(p => ({ p, n: 2 })) }; g.eq.maq_curl.conf = 'sentado';
for (const k in g.eq) if (k.startsWith('maq')) { g.eq[k].maqId = 'm-demo-' + k; nuevaTabla(g.eq[k], { unidad: 'nivel', pos: posicionesSinKg(12) }).at = T0; }
const p = D.perfilNuevo({ id: 'perfil-demo15', alias: 'DEMO Alex', edad: 34, nivel: 'intermedio', meses: 18, constancia: 'media', dias: 3, gymId: g.id, creado: T0, updatedAt: T0 }), ses = [], FO = ['espalda', 'pecho', 'pierna', 'hombros', 'biceps'];
for (let i = 0; i < 15; i++) {
  const t = T0 + i * 2 * DIA, foco = FO[i % 5], prop = proponer({ perfil: p, gym: g, sesiones: ses, ahora: t, minutos: 60, foco, fuera: [], zonasHoy: [], energia: 'normal', modo: 'auto' }); prop.motivo = 'Sesión de demostración.';
  const s = D.sesionNueva({ perfil: p, gym: g, prop, minutos: 60, energia: 'normal', ahora: t }); s.id = `sesion-demo-${i + 1}`; s.zona = 'America/Bogota'; s.dia = new Date(t - 5 * 36e5).toISOString().slice(0, 10); let q = 0;
  s.ejercicios.forEach((x, j) => { x.id = `ej-demo-${i}-${j}`; if (i === 6 && j === 3) return; const e = ejercicio(x.ejId), { ops, estado } = opciones(e, g), ini = ops[Math.min(ops.length - 1, 2 + (e.comp ? 2 : 0))];
    for (let k = 0; k < x.previstas; k++) { const r = recomendar({ ej: e, ops, estado, perfil: p, rango: x.rango, previstas: x.previstas, expos: D.exposiciones(ses, x.clave), hoy: x.series, ahora: t }), c = r.accion === 'calibrar' ? ini : r.carga || ini, u = D.exposiciones(ses, x.clave).at(-1)?.series.filter(z => mismaCarga(z.carga, c)).at(-1), reps = Math.max(6, Math.min(x.rango[1], (u?.reps ?? x.rango[0]) + (u ? 2 : 1) - (k === 2 && !u ? 1 : 0))); const at = t + (++q) * 18e4;
      D.ponerSerie(s, x.id, { id: `serie-demo-${i}-${j}-${k}`, at, fecha: new Date(at).toISOString(), dia: s.dia, tipo: 'trabajo', lado: e.uni ? 'ambos' : null, lados: null, objetivo: { carga: r.carga, reps: r.reps }, propuesta: r.carga, unidad: c.u, accion: r.accion, decision: r.carga && orden(r.carga) === orden(c) ? 'aceptada' : 'otro', carga: c, reps, margen: 2, tecnica: 'buena', molestia: 'no', estado: 'realizada', version: r.version }); } });
  D.cerrarSesion(s, t + 52 * 6e4); s.updatedAt = t; ses.push(s);
}
const out = D.exportar({ perfil: p, gimnasios: [g], sesiones: ses, ahora: T0 + 30 * DIA }); const v = D.validar(JSON.stringify(out)); if (!v.ok) throw new Error(v.error);
writeFileSync(new URL('./demo.json', import.meta.url), JSON.stringify(out)); console.log('demo.json', out.sesiones.length, 'sesiones');
