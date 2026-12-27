// Motor de cargas: determinista, sin red ni IA. Misma entrada + misma versión = misma recomendación.
import { CFG, VERSION_REGLAS } from './config.js';
import { orden, mismaCarga, salto, fmtCarga } from './cargas.js';

const DIA = 864e5;
const trabajo = s => s.filter(x => x.tipo === 'trabajo' && x.reps !== null && x.reps !== undefined);
/** Carga más usada en las series de trabajo; en empate, la última. */
export function cargaPrincipal(series) {
  const t = trabajo(series); let mejor = null, n = 0;
  for (let i = t.length - 1; i >= 0; i--) { const c = t.filter(x => mismaCarga(x.carga, t[i].carga)).length; if (c > n) { n = c; mejor = t[i].carga; } }
  return mejor;
}
const veces = n => n === 1 ? 'en tu última sesión' : n === 2 ? 'en dos sesiones' : `en ${n} sesiones`;
const plural = (n, a, b) => n === 1 ? a : b;

function evaluar(ex, hi, carga) {
  const t = trabajo(ex.series), m = t.filter(s => mismaCarga(s.carga, carga));
  const tope = m.length >= Math.max(CFG.seriesMin, ex.previstas || CFG.seriesMin) && m.every(s => s.reps >= hi);
  const rirs = m.map(s => s.margen).filter(x => x !== null && x !== undefined);
  return { n: m.length, tope, dolor: t.some(s => s.molestia === 'nueva'), mala: t.some(s => s.tecnica === 'mala'), sinTecnica: m.some(s => !s.tecnica),
    rirConocido: rirs.length === m.length && m.length > 0, rirMin: rirs.length ? Math.min(...rirs) : null, bajas: t.filter(s => s.reps < CFG.repsMin).length, minReps: m.length ? Math.min(...m.map(s => s.reps)) : 0, total: m.reduce((a, s) => a + s.reps, 0) };
}

/**
 * c: { ej, ops, estado, perfil:{nivel}, rango:[lo,hi], previstas, expos:[{at,series,previstas}] (antigua→reciente, comparables),
 *      ritmo (hoy: 'corto' | 'biserie' | null; también en cada exposición), hoy:[series], rechazo, energia, antecedente:{carga,reps,at,margen}, ahora, zonaMolesta }
 */
export function recomendar(c) {
  const { ej, ops = [], rango: [lo, hi], expos = [], hoy = [] } = c, nivel = c.perfil?.nivel || 'principiante', ahora = c.ahora ?? 0;
  const prev = c.previstas || CFG.seriesBase;
  const idx = x => { let r = -1; ops.forEach((o, i) => { if (orden(o) <= orden(x)) r = i; }); return r; };
  const exacta = x => ops.find(o => mismaCarga(o, x));
  const sig = x => ops[idx(x) + 1] || null, ant = x => { const i = idx(x); return i < 0 ? null : exacta(x) ? ops[i - 1] || null : ops[i]; };
  const fin = (accion, carga, reps, motivo, confianza, extra = {}) => {
    const objetivo = carga, s = objetivo ? sig(objetivo) : null;
    let entrada = null;
    if (objetivo) { const lim = (objetivo.k === 'placa' || objetivo.k === 'banda') && objetivo.v == null ? Math.floor(objetivo.ix * .6) : null; entrada = ops.filter(o => lim !== null ? o.ix <= lim : (o.v ?? 0) <= (objetivo.v ?? 0) * .7).at(-1) || ops[0] || objetivo; if (orden(entrada) > orden(objetivo)) entrada = objetivo; }
    const j = s ? salto(objetivo, s) : null;
    return { version: VERSION_REGLAS, accion, carga, unidad: carga?.u ?? null, reps, motivo, confianza, tipo: 'trabajo', descansoExtra: 0, entrada, objetivo,
      siguiente: s ? { carga: s, salto: j, condicion: `Cuando completes ${prev} series de ${hi} con ${CFG.rirMinSubir} o más de margen${j > CFG.saltoRevision ? '; es un salto grande y pediría una prueba corta' : ''}.` } : null,
      opciones: ops, alternativa: null, ...extra };
  };

  if (c.zonaMolesta) return fin('detener', null, null, `Hoy marcaste molestia en ${c.zonaMolesta}. Mejor cambia este movimiento.`, 'alta', { alternativa: ej.acc || null });
  const U = hoy.at(-1), ult = expos.at(-1), base = ult ? cargaPrincipal(ult.series) : null;

  // ---------- Durante el ejercicio ----------
  if (U) {
    if (hoy.some(s => s.molestia === 'nueva')) return fin('detener', null, null, 'Registraste dolor. Detén este movimiento; lo que hiciste ya quedó guardado.', 'alta', { alternativa: ej.acc || null });
    const calibrando = !base || hoy.every(s => s.tipo === 'aprox');
    const L = fmtCarga(U.carga);
    if (U.reps < CFG.repsMin || U.tecnica === 'mala') {
      const causa = U.reps < CFG.repsMin ? `Hiciste ${U.reps} ${plural(U.reps, 'repetición', 'repeticiones')} con ${L}` : `La técnica se perdió con ${L}`;
      const volver = base && exacta(base) && orden(U.carga) > orden(base) ? exacta(base) : ant(U.carga);
      if (volver) return fin('reducir', volver, lo, `${causa}. Descansa un poco más y ${base && mismaCarga(volver, base) ? 'vuelve a' : 'prueba'} ${fmtCarga(volver)}.`, 'alta', { descansoExtra: CFG.descansoExtra });
      if (U.reps < CFG.repsMin) return fin('variante', exacta(U.carga) || U.carga, lo, `${causa} y no hay un peso menor disponible. Descansa más o usa una variante más accesible.`, 'alta', { descansoExtra: CFG.descansoExtra, alternativa: ej.acc || null });
      return fin('recuperar', exacta(U.carga) || U.carga, lo, `${causa}. Descansa más y haz menos repeticiones, limpias.`, 'media', { descansoExtra: CFG.descansoExtra, alternativa: ej.acc || null });
    }
    if (U.margen === 0) {
      const P = hoy.at(-2), dos = P && P.margen === 0 && mismaCarga(P.carga, U.carga), menos = ant(U.carga);
      if (dos && menos) return fin('reducir', menos, lo, `Dos series seguidas sin margen con ${L}. Baja a ${fmtCarga(menos)} para seguir con buena técnica.`, 'alta', { descansoExtra: CFG.descansoExtra });
      return fin('recuperar', exacta(U.carga) || U.carga, Math.max(CFG.repsMin, Math.min(U.reps - 1, hi)), 'Llegaste al límite. Descansa un poco más y deja al menos una repetición sin hacer.', 'alta', { descansoExtra: CFG.descansoExtra });
    }
    if (calibrando && U.margen === 3 && U.reps >= (U.tipo === 'aprox' ? CFG.repsMin : hi) && !c.rechazo && c.energia !== 'baja') {
      const exp = nivel === 'intermedio' || nivel === 'avanzado'; let s = sig(U.carga);
      const s2 = exp && s && U.carga.k !== 'banda' ? sig(s) : null; if (s2 && U.tipo === 'aprox' && (salto(U.carga, s2) ?? .5) <= .5) s = s2;
      const nApr = hoy.filter(x => x.tipo === 'aprox').length;
      if (s) return fin('subir', s, U.tipo === 'aprox' ? CFG.tiempo.repsAprox : lo, `Hiciste ${U.reps} con ${L} y te sobraban 3 o más. Descansa y prueba ${fmtCarga(s)}.`, 'baja', { tipo: U.tipo === 'aprox' && nApr < 3 ? 'aprox' : 'trabajo', prueba: true });
    }
    const carga = exacta(U.carga) || U.carga, r = Math.max(lo, Math.min(hi, U.margen >= 2 ? U.reps + 1 : U.reps));
    if (U.tipo === 'aprox') return fin('mantener', carga, lo, `${L} se ve adecuada para trabajar. Empieza tus series con esa carga.`, 'media');
    const m = U.margen === null || U.margen === undefined ? 'No sabemos cuánto te sobraba: mantén la carga y fíjate al terminar.' : c.rechazo ? 'Mantienes la carga que elegiste.' : U.reps >= hi ? `Llegaste a ${hi}. Mantén la carga y repítelo en las demás series.` : `Te ${U.margen === 1 ? 'quedaba 1' : `quedaban ${U.margen}${U.margen === 3 ? ' o más' : ''}`}. Mantén la carga${r > U.reps ? ' y busca una repetición más si sale limpia' : ''}.`;
    return fin('mantener', carga, r, m, U.margen == null ? 'baja' : 'media');
  }

  // ---------- Sin historial comparable ----------
  if (!base) {
    if (c.estado === 'bw') return fin('calibrar', ops[0], lo, 'Primera vez: haz repeticiones limpias y detente cuando creas que te quedan 2.', 'baja', { tipo: 'aprox', porCalibrar: true });
    const A = c.antecedente;
    if (A?.carga && A.reps && ops.length) {
      const deficit = lo + 3 - A.reps, viejo = A.at && ahora - A.at > CFG.diasAntecedenteViejo * DIA;
      let i = idx(A.carga);
      if (deficit > 0 || !exacta(A.carga)) {
        if (A.carga.v && A.carga.u !== 'nivel' && A.carga.k !== 'placa') { const max = A.carga.v * (1 - .05 - .025 * Math.max(0, deficit)); while (i > 0 && ops[i].v > max) i--; } else if (deficit > 0) i = Math.max(0, i - (deficit > 2 ? 2 : 1));
      }
      if (viejo) i = Math.max(0, i - 1);
      const o = ops[Math.max(0, i)];
      if (orden(o) <= orden(A.carga)) return fin('comprobar', o, lo, `Me dijiste que tu máximo limpio fue ${A.reps} con ${fmtCarga(A.carga)}${viejo ? ', hace tiempo' : ''}. Comprueba primero ${fmtCarga(o)} × ${lo} dejando 2 o 3 sin hacer.`, 'baja', { tipo: 'aprox', antecedente: true });
      return fin('variante', null, null, `La carga más baja disponible (${fmtCarga(o)}) supera lo que me contaste. Usa una variante más accesible.`, 'media', { alternativa: ej.acc || null });
    }
    if (!ops.length) return fin('calibrar', null, CFG.tiempo.repsAprox, c.estado === 'sin_tabla' ? 'Aún no conozco las placas de esta máquina. Empieza por una de las primeras posiciones y anota cuál usaste.' : 'Faltan pesos confirmados. Elige uno ligero y anótalo.', 'baja', { tipo: 'aprox', porCalibrar: true, libre: true });
    return fin('calibrar', ops[0], CFG.tiempo.repsAprox, `Primera vez: ensaya la técnica con ${fmtCarga(ops[0])}. Si ya conoces tu peso, elígelo.`, 'baja', { tipo: 'aprox', porCalibrar: true });
  }

  // ---------- Con historial ----------
  const E = evaluar(ult, hi, base), dias = Math.floor((ahora - ult.at) / DIA), aqui = exacta(base), L = fmtCarga(base);
  if (dias > CFG.diasPausa) { const o = ant(base) || aqui || ops[0] || base; return fin('calibrar', o, lo, `Pasaron ${dias} días desde tu último registro (${L} × ${E.minReps}). Vuelve con ${fmtCarga(o)} y recalibramos.`, 'baja', { tipo: 'aprox' }); }
  if (!aqui && ops.length) { const o = ops[Math.max(0, idx(base))]; return orden(o) <= orden(base) ? fin('comprobar', o, lo, `Aquí no está ${L}. ${fmtCarga(o)} es lo más cercano por debajo.`, 'media') : fin('variante', null, null, `Aquí la carga mínima es ${fmtCarga(o)}, más de lo que usabas. Conviene otra variante.`, 'media', { alternativa: ej.acc || null }); }
  const carga = aqui || base, masUna = Math.max(lo, Math.min(hi, E.minReps + 1));
  if (E.dolor) return fin('revisar', ant(carga) || carga, lo, 'La última vez registraste dolor. Si hoy sigue, cambia el ejercicio; si no, empieza más ligero y sin subir.', 'media', { alternativa: ej.acc || null });
  if (E.bajas >= Math.ceil(trabajo(ult.series).length / 2) && !E.mala && ult.ritmo && !c.ritmo) return fin('comprobar', carga, lo, `La última vez no llegaste a ${CFG.repsMin} con ${L}, pero descansaste menos. Hoy, con descanso normal, prueba el mismo peso.`, 'media');
  if (E.bajas >= Math.ceil(trabajo(ult.series).length / 2) || E.mala) { const m = ant(carga); return m ? fin('reducir', m, lo, `La última vez ${E.mala ? 'la técnica se perdió' : `no llegaste a ${CFG.repsMin}`} con ${L}. Empieza con ${fmtCarga(m)}.`, 'alta') : fin('variante', carga, lo, `${L} todavía exige demasiado y no hay algo menor. Prueba una variante más accesible.`, 'media', { alternativa: ej.acc || null }); }
  const mismas = expos.filter(x => mismaCarga(cargaPrincipal(x.series), base)).map(x => ({ ...evaluar(x, hi, base), ritmo: x.ritmo || null }));
  const [a, b, d] = mismas.slice(-3);
  if (d && a.ritmo === b.ritmo && b.ritmo === d.ritmo && b.total < a.total && d.total < b.total && !E.tope) return fin('revisar', carga, lo, `Tus dos últimas sesiones con ${L} rindieron menos. Mantén o baja, y revisa sueño, descanso y comida antes de subir.`, 'media');
  if (E.tope) {
    let racha = 0; for (let i = expos.length - 1; i >= 0; i--) { const v = evaluar(expos[i], hi, base); if (v.tope && mismaCarga(cargaPrincipal(expos[i].series), base) && !v.dolor && !v.mala && v.rirConocido && v.rirMin >= CFG.rirMinSubir) racha++; else break; }
    if (!E.rirConocido) return fin('comprobar', carga, hi, `Completaste ${E.n} series de ${hi} con ${L}, pero falta saber cuánto te sobraba. Repite y márcalo para decidir la subida.`, 'baja');
    if (E.rirMin < CFG.rirMinSubir) return fin('mantener', carga, hi, `Llegaste a ${hi} con ${L}, pero sin margen. Repítelo con al menos una de sobra antes de subir.`, 'alta');
    const s = sig(carga);
    if (!s) return fin('consolidar', carga, hi, ej.carga === 'bw' ? `Ya dominas ${hi} repeticiones. Baja más lento${ej.dif ? ' o prueba una variante más exigente' : ''}.` : `${L} es lo máximo disponible y ya lo dominas. Consolida: baja más lento o prueba otra variante.`, 'alta', { alternativa: ej.dif || null, maximo: true });
    if (c.energia === 'baja') return fin('mantener', carga, hi, `Ya podrías subir, pero hoy tienes poca energía. Repite ${L} y subimos la próxima.`, 'media');
    if (c.rechazo) return fin('mantener', carga, hi, `Mantienes ${L}, como elegiste.`, 'alta');
    const j = salto(carga, s), pide = Math.max(CFG.exposicionesParaSubir[nivel] ?? 2, E.sinTecnica ? 2 : 1, carga.k === 'banda' ? 2 : 1, j > CFG.saltoDesproporcionado ? CFG.exposicionesSaltoGrande : 1);
    if (racha < pide) return fin(j > CFG.saltoDesproporcionado ? 'consolidar' : 'mantener', carga, hi, `Muy bien: ${E.n} × ${hi} con ${L}. Repítelo ${pide - racha === 1 ? 'una sesión más' : `${pide - racha} sesiones más`} y probamos ${fmtCarga(s)}${j > CFG.saltoDesproporcionado ? `, porque es un salto del ${Math.round(j * 100)} %` : ''}.`, 'media');
    const porque = `Con ${L} ya completaste ${E.n} series de ${hi} ${veces(Math.min(racha, 9))} y te ${E.rirMin === 1 ? 'quedaba al menos una más' : `quedaban ${E.rirMin} o más`}.`;
    if (j !== null && j > CFG.saltoRevision) return fin('comprobar_salto', s, lo, `${porque} El siguiente peso sube ${Math.round(j * 100)} %: haz una sola serie de prueba y decide.`, 'media', { prueba: true });
    return fin('subir', s, lo, `Prueba ${fmtCarga(s)} para ${lo}. ${porque}`, racha >= 2 ? 'alta' : 'media');
  }
  if (E.n < Math.max(CFG.seriesMin, Math.min(ult.previstas || 3, CFG.seriesMax))) return fin('comprobar', carga, masUna, `La última vez registraste ${E.n} de ${ult.previstas || 3} series con ${L}. Completa las series antes de subir.`, 'media');
  if (!E.rirConocido) return fin('comprobar', carga, masUna, `Repite ${L} y marca cuánto te sobra; así sabremos cuándo subir.`, 'baja');
  if (c.ritmo && !ult.ritmo) return fin('mantener', carga, Math.max(lo, Math.min(hi, E.minReps)), `La última vez hiciste ${E.minReps} con ${L}. Hoy descansas menos: repetir lo mismo ya es avanzar.`, 'media');
  return fin('mantener', carga, masUna, `La última vez tu serie más corta fue de ${E.minReps} con ${L}. Busca ${masUna} limpias.`, 'alta');
}
