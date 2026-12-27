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
/** Carga de la que se parte la próxima vez: la última, si ese día se subió y salió bien; si no, la más usada. */
function cargaBase(series, lo) {
  const p = cargaPrincipal(series), u = trabajo(series).at(-1);
  return u && p && orden(u.carga) > orden(p) && u.carga.u === p.u && u.reps >= lo && u.margen >= 1 && u.tecnica !== 'mala' ? u.carga : p;
}
const veces = n => n === 1 ? 'en tu última sesión' : n === 2 ? 'en dos sesiones' : `en ${n} sesiones`;
const plural = (n, a, b) => n === 1 ? a : b;

function evaluar(ex, hi, carga) {
  const t = trabajo(ex.series), m = t.filter(s => mismaCarga(s.carga, carga));
  const tope = m.length >= Math.max(CFG.seriesMin, ex.previstas || CFG.seriesMin) && m.every(s => s.reps >= hi);
  const rirs = m.map(s => s.margen).filter(x => x !== null && x !== undefined);
  return { n: m.length, tope, dolor: t.some(s => s.molestia === 'nueva'), mala: t.some(s => s.tecnica === 'mala'), sinTecnica: m.some(s => !s.tecnica),
    todasFaciles: t.length >= 2 && t.every(s => s.margen >= 3), ultReps: m.at(-1)?.reps ?? 0, serie: m.map(s => s.reps),
    rirConocido: rirs.length === m.length && m.length > 0, rirMin: rirs.length ? Math.min(...rirs) : null, bajas: t.filter(s => s.reps < CFG.repsMin).length, minReps: m.length ? Math.min(...m.map(s => s.reps)) : 0, total: m.reduce((a, s) => a + s.reps, 0) };
}

/** Una sesión en una línea: carga principal, repeticiones por serie y margen medio. */
function resumir(series) {
  const carga = cargaPrincipal(series); if (!carga) return null; const t = trabajo(series).filter(s => mismaCarga(s.carga, carga)), m = t.map(s => s.margen).filter(x => x != null);
  return { carga, serie: t.map(s => s.reps), margen: m.length === t.length && m.length ? m.reduce((a, b) => a + b, 0) / m.length : null };
}
/** ¿b mejora a a? Más carga, más repeticiones en las mismas primeras series, o lo mismo con una repetición más de sobra. dif: repeticiones de diferencia. */
export function cambioDe(antes, ahora) {
  const a = resumir(antes || []), b = resumir(ahora || []); if (!a || !b || a.carga.u !== b.carga.u) return null;
  const d = Math.sign(orden(b.carga) - orden(a.carga)); if (d) return { signo: d, tipo: 'carga', de: a.carga, a: b.carga, dif: 0 };
  const k = Math.min(a.serie.length, b.serie.length), dif = b.serie.slice(0, k).reduce((x, y) => x + y, 0) - a.serie.slice(0, k).reduce((x, y) => x + y, 0);
  if (dif) return { signo: Math.sign(dif), tipo: 'reps', de: a.carga, a: b.carga, dif };
  return a.margen !== null && b.margen !== null && b.margen - a.margen >= 1 ? { signo: 1, tipo: 'margen', de: a.carga, a: b.carga, dif: 0 } : { signo: 0, tipo: 'igual', de: a.carga, a: b.carga, dif: 0 };
}
/** Sesiones seguidas con la misma carga y descanso sin superar a la mejor de ellas. Una pausa o un cambio de carga empieza de nuevo. */
export function sinMejorar(expos) {
  const u = expos.at(-1), base = u && cargaPrincipal(u.series); if (!base) return 0; const l = [];
  for (let i = expos.length - 1; i >= 0; i--) { const x = expos[i], c = cargaPrincipal(x.series); if (!c || !mismaCarga(c, base) || (x.ritmo || null) !== (u.ritmo || null) || (l.length && l[0].at - x.at > CFG.diasPausa * DIA)) break; l.unshift(x); }
  let mejor = 0; for (let i = 1; i < l.length; i++) if (cambioDe(l[mejor].series, l[i].series)?.signo > 0) mejor = i;
  return l.length - mejor;
}

/** Dos bajadas seguidas, comparando las mismas primeras series: hacer menos series no es rendir menos. */
function menosReps(a, b, d) { const k = Math.min(a.n, b.n, d.n), t = x => x.serie.slice(0, k).reduce((p, r) => p + r, 0); return t(b) < t(a) && t(d) < t(b); }

/**
 * c: { ej, ops, estado, perfil:{nivel}, rango:[lo,hi], previstas, expos:[{at,series,previstas}] (antigua→reciente, comparables),
 *      hueco (mayor número de días seguidos sin entrenar nada desde el último registro), referencia:{carga,reps,at,lugar,libre} (mismo ejercicio en otra máquina o unidad),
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
  const U = hoy.at(-1), ult = expos.at(-1), base = ult ? cargaBase(ult.series, lo) : null, B = CFG.busqueda;
  const exp = nivel === 'intermedio' || nivel === 'avanzado', diasUlt = ult ? Math.floor((ahora - ult.at) / DIA) : 0, pausa = diasUlt > CFG.diasPausa;
  // Tamaño relativo de una carga. Sin kilos se usa el número de posición solo para decidir el tamaño del paso, nunca como peso.
  const peso = o => o.v > 0 && o.u !== 'nivel' ? o.v : (o.ix ?? 0) + 1;
  /** Cuántas podría hacer con «o» si con «x» puede hacer n (fórmula de Epley, solo como freno). */
  const caben = (n, x, o) => 30 * ((1 + n / 30) * peso(x) / peso(o) - 1);
  const hasta = (x, f) => ops.filter(o => peso(o) <= peso(x) * f * 1.001).at(-1) || null;
  const bajar = (x, r) => { const o = hasta(x, (1 + r / 30) / (1 + (lo + 2) / 30)); return exp && x.k !== 'banda' && o && orden(o) < orden(x) ? o : ant(x); };
  /** Primera prueba: lo más ligero, o un poco más si hay experiencia. */
  const inicio = () => { const l = ops.filter(o => o.k !== 'bw'); if (!exp || !l.length || l[0].k === 'banda' || l[0].k === 'barra') return ops[0]; const i = l[0].k === 'par' || l[0].k === 'una' ? (ej.comp ? B.inicioMancuerna : 0) : l[0].k === 'discos' ? l.filter(o => o.v <= l.at(-1).v * B.inicioComp).length - 1 : Math.floor(l.length * (ej.comp ? B.inicioComp : B.inicioAisl)); return l[Math.max(0, Math.min(l.length - 1, i))]; };
  const repsEn = (x, r, o) => exp && x.k !== 'banda' ? Math.max(lo, Math.min(hi, Math.floor(caben(r, x, o)) - 2)) : lo;
  const topar = o => pausa && o && base && orden(o) > orden(base) ? exacta(base) || ant(base) : o;

  // ---------- Durante el ejercicio ----------
  if (U) {
    if (hoy.some(s => s.molestia === 'nueva')) return fin('detener', null, null, 'Registraste dolor. Detén este movimiento; lo que hiciste ya quedó guardado.', 'alta', { alternativa: ej.acc || null });
    const calibrando = !base || hoy.some(s => s.tipo === 'aprox'), prueba = U.tipo === 'aprox';
    const L = fmtCarga(U.carga);
    if (U.reps < CFG.repsMin || U.tecnica === 'mala') {
      const causa = U.reps < CFG.repsMin ? `Hiciste ${U.reps} ${plural(U.reps, 'repetición', 'repeticiones')} con ${L}` : `La técnica se perdió con ${L}`;
      const volver = base && exacta(base) && orden(U.carga) > orden(base) ? exacta(base) : prueba ? bajar(U.carga, Math.min(U.reps, lo)) : ant(U.carga);
      if (volver) return fin('reducir', volver, prueba && U.tecnica !== 'mala' ? repsEn(U.carga, U.reps, volver) : lo, `${causa}. Descansa un poco más y ${base && mismaCarga(volver, base) ? 'vuelve a' : 'prueba'} ${fmtCarga(volver)}.`, 'alta', { descansoExtra: CFG.descansoExtra });
      if (U.reps < CFG.repsMin) return fin('variante', exacta(U.carga) || U.carga, lo, `${causa} y no hay un peso menor disponible. Descansa más o usa una variante más accesible.`, 'alta', { descansoExtra: CFG.descansoExtra, alternativa: ej.acc || null });
      return fin('recuperar', exacta(U.carga) || U.carga, lo, `${causa}. Descansa más y haz menos repeticiones, limpias.`, 'media', { descansoExtra: CFG.descansoExtra, alternativa: ej.acc || null });
    }
    if (U.margen === 0) {
      const P = hoy.at(-2), dos = P && P.margen === 0 && mismaCarga(P.carga, U.carga), menos = ant(U.carga);
      if (prueba && bajar(U.carga, U.reps)) { const b = bajar(U.carga, U.reps); return fin('reducir', b, repsEn(U.carga, U.reps, b), `Con ${L} llegaste al límite. Trabaja con ${fmtCarga(b)}.`, 'alta', { descansoExtra: CFG.descansoExtra }); }
      if (dos && menos) return fin('reducir', menos, lo, `Dos series seguidas sin margen con ${L}. Baja a ${fmtCarga(menos)} para seguir con buena técnica.`, 'alta', { descansoExtra: CFG.descansoExtra });
      return fin('recuperar', exacta(U.carga) || U.carga, Math.max(CFG.repsMin, Math.min(U.reps - 1, hi)), 'Llegaste al límite. Descansa un poco más y deja al menos una repetición sin hacer.', 'alta', { descansoExtra: CFG.descansoExtra });
    }
    if (calibrando && U.margen >= 3 && !c.rechazo && c.energia !== 'baja') {
      const n = U.reps + U.margen, sobra = `Hiciste ${U.reps} con ${L} y te sobraban ${U.margen >= 10 ? '10 o más' : U.margen >= 5 ? '5 o más' : prueba ? '3 o 4' : '3 o más'}.`, un = sig(U.carga);
      const f = U.margen >= 10 ? !base && hoy.length <= 2 ? B.muchas : B.muchasDespues : B.varias, lejos = exp && prueba && U.margen >= 5 && U.carga.k !== 'banda' ? hasta(U.carga, f) : null;
      let s = lejos && orden(lejos) > orden(U.carga) ? lejos : un;
      // Un paso se da si, aun en el peor caso, quedan repeticiones de sobra; con «10 o más» siempre cabe al menos uno.
      if (s && U.carga.k !== 'banda' && !(prueba && U.margen >= 10) && caben(n, U.carga, s) < (prueba && U.margen >= 5 ? CFG.repsMin : lo + 1)) s = null;
      if (s && U.carga.k === 'banda' && !(U.margen >= 5 || U.reps >= hi)) s = null;
      const t = topar(s), freno = s && orden(t) < orden(s); s = t && orden(t) > orden(U.carga) ? t : null;
      const nApr = hoy.filter(x => x.tipo === 'aprox').length, sigue = prueba && U.margen >= 5 && nApr < B.maxPruebas;
      if (s) return fin('subir', s, sigue ? CFG.tiempo.repsAprox : lo, `${sobra} ${sigue ? 'Descansa y prueba' : 'Trabaja con'} ${fmtCarga(s)}.${freno ? ' Hoy no pasamos de lo que usabas antes de la pausa.' : ''}`, sigue ? 'baja' : 'media', { tipo: sigue ? 'aprox' : 'trabajo', prueba: true });
      if (prueba) return fin('mantener', exacta(U.carga) || U.carga, freno || U.margen < 5 ? lo : hi, `${sobra} ${freno ? 'Hoy trabaja con esta carga: no pasamos de lo que usabas antes de la pausa.' : U.margen < 5 ? 'Es tu carga: empieza tus series.' : un ? `El siguiente peso es un salto grande. Trabaja con este hasta ${hi} repeticiones.` : 'Es lo máximo disponible aquí. Trabaja con más repeticiones.'}`, 'media');
    }
    const carga = exacta(U.carga) || U.carga, r = Math.max(lo, Math.min(hi, U.reps + (U.margen >= 3 ? 2 : U.margen >= 2 ? 1 : 0)));
    if (prueba && U.margen == null && U.reps >= lo) return fin('mantener', carga, lo, `No marcaste cuántas te sobraban con ${L}. Si la sentiste ligera, sube con + y márcalo en la próxima.`, 'baja');
    if (prueba) return fin('mantener', carga, lo, `${L} se ve adecuada para trabajar. Empieza tus series con esa carga.`, 'media');
    const m = U.margen === null || U.margen === undefined ? 'No sabemos cuánto te sobraba: mantén la carga y fíjate al terminar.' : c.rechazo ? 'Mantienes la carga que elegiste.' : U.reps >= hi ? `Llegaste a ${hi}. Mantén la carga y repítelo en las demás series.` : `Te ${U.margen === 1 ? 'quedaba 1' : `quedaban ${U.margen}${U.margen >= 3 ? ' o más' : ''}`}. Mantén la carga${r > U.reps ? ` y busca ${r - U.reps === 1 ? 'una repetición' : `${r - U.reps} repeticiones`} más si salen limpias` : ''}.`;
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
    const R = c.referencia;
    if (R?.carga && ops.length) {
      const viejo = ahora - R.at > CFG.diasPausa * DIA, en = `${R.lugar ? `En ${R.lugar}` : 'En otra unidad'} hacías ${fmtCarga(R.carga)} × ${R.reps}`, k = R.carga.u === ops[0].u ? 1 : R.carga.u === 'lb' ? .4536 : 2.2046, sabe = R.carga.v > 0 && R.carga.u !== 'nivel' && ops[0].u !== 'nivel' && ops.some(o => o.v > 0);
      if (sabe) { const max = R.carga.v * k * (R.libre ? B.otraUnidad : B.otroLugar) * (viejo ? CFG.vuelta[1][1] : 1), o = ops.filter(o => o.v <= max * 1.001).at(-1) || ops[0]; return fin('comprobar', o, CFG.tiempo.repsAprox, `${en}. ${R.libre ? 'Aquí los pesos van en otra unidad: comprueba' : 'Otra máquina puede sentirse distinta: prueba primero'} ${fmtCarga(o)}.`, 'baja', { tipo: 'aprox', deOtro: true }); }
      const o = inicio(); return fin('calibrar', o, CFG.tiempo.repsAprox, `${en}. Aquí la misma posición puede pesar distinto: empieza con ${fmtCarga(o)} y subimos rápido.`, 'baja', { tipo: 'aprox', porCalibrar: true, deOtro: true });
    }
    if (!ops.length) return fin('calibrar', null, CFG.tiempo.repsAprox, c.estado === 'sin_tabla' ? 'Aún no conozco las placas de esta máquina. Empieza por una de las primeras posiciones y anota cuál usaste.' : 'Faltan pesos confirmados. Elige uno ligero y anótalo.', 'baja', { tipo: 'aprox', porCalibrar: true, libre: true });
    const o = inicio(); return fin('calibrar', o, CFG.tiempo.repsAprox, `Primera vez: haz una prueba con ${fmtCarga(o)} y dime cuántas te sobraron. Si ya conoces tu peso, dímelo.`, 'baja', { tipo: 'aprox', porCalibrar: true });
  }

  // ---------- Con historial ----------
  const E = evaluar(ult, hi, base), dias = Math.floor((ahora - ult.at) / DIA), aqui = exacta(base), L = fmtCarga(base);
  if (pausa) {
    const activo = c.hueco != null && c.hueco <= CFG.diasPausa, [, f, pasos] = activo ? CFG.vuelta[0] : CFG.vuelta.find(x => dias <= x[0]);
    const i = Math.max(0, idx(base)), kilos = base.v > 0 && base.u !== 'nivel', o = (kilos ? hasta(base, f) : ops[Math.max(0, i - pasos)]) || ops[0] || base, menor = orden(o) < orden(base) ? o : ant(base) || aqui || o;
    if (orden(menor) > orden(base)) return fin('variante', null, null, `Aquí la carga mínima es ${fmtCarga(menor)}, más de lo que usabas. Conviene otra variante.`, 'media', { alternativa: ej.acc || null });
    return fin('calibrar', menor, lo, `${activo ? `Hace ${dias} días que no haces este ejercicio` : `Vuelves después de ${dias} días`}. Antes hacías ${L} × ${E.minReps}: ${base.k === 'bw' ? `haz ${lo} limpias y deja varias sin hacer` : `empieza con ${fmtCarga(menor)}${orden(menor) < orden(base) ? ` y hoy no pases de ${fmtCarga(base, true)}` : ''}`}.`, 'baja', { tipo: 'aprox', vuelta: true });
  }
  if (!aqui && ops.length) { const o = ops[Math.max(0, idx(base))]; return orden(o) <= orden(base) ? fin('comprobar', o, lo, `Aquí no está ${L}. ${fmtCarga(o)} es lo más cercano por debajo.`, 'media') : fin('variante', null, null, `Aquí la carga mínima es ${fmtCarga(o)}, más de lo que usabas. Conviene otra variante.`, 'media', { alternativa: ej.acc || null }); }
  const carga = aqui || base, masUna = Math.max(lo, Math.min(hi, E.minReps + 1));
  if (E.dolor) return fin('revisar', ant(carga) || carga, lo, 'La última vez registraste dolor. Si hoy sigue, cambia el ejercicio; si no, empieza más ligero y sin subir.', 'media', { alternativa: ej.acc || null });
  if (E.bajas >= Math.ceil(trabajo(ult.series).length / 2) && !E.mala && ult.ritmo && !c.ritmo) return fin('comprobar', carga, lo, `La última vez no llegaste a ${CFG.repsMin} con ${L}, pero descansaste menos. Hoy, con descanso normal, prueba el mismo peso.`, 'media');
  if (E.bajas >= Math.ceil(trabajo(ult.series).length / 2) || E.mala) { const m = ant(carga); return m ? fin('reducir', m, lo, `La última vez ${E.mala ? 'la técnica se perdió' : `no llegaste a ${CFG.repsMin}`} con ${L}. Empieza con ${fmtCarga(m)}.`, 'alta') : fin('variante', carga, lo, `${L} todavía exige demasiado y no hay algo menor. Prueba una variante más accesible.`, 'media', { alternativa: ej.acc || null }); }
  // Todas las series sobradas: la carga se quedó corta, así que se vuelve a buscar con una prueba
  if (E.todasFaciles && !c.rechazo && c.energia !== 'baja' && E.minReps >= CFG.repsMin && base.k !== 'bw') {
    const s = sig(carga), pide = nivel === 'principiante' || nivel === 'regreso' ? hi : lo;
    if (s && E.minReps >= pide && (base.k === 'banda' ? E.minReps >= hi : caben(E.ultReps + 3, carga, s) >= CFG.repsMin + 1)) return fin('subir', s, CFG.tiempo.repsAprox, `La última vez te sobraron 3 o más en todas las series con ${L}. Haz una prueba con ${fmtCarga(s)} y ajustamos.`, 'media', { tipo: 'aprox', prueba: true });
  }
  const mismas = expos.filter(x => mismaCarga(cargaPrincipal(x.series), base)).map(x => ({ ...evaluar(x, hi, base), ritmo: x.ritmo || null }));
  const quieto = sinMejorar(expos), dijoNo = expos.slice(-2).some(x => x.series.some(q => q.accion === 'estancado' && ['mantener', 'otro'].includes(q.decision)));
  if (quieto >= CFG.sesionesEstancado && !E.tope && !dijoNo && !c.rechazo && c.energia !== 'baja' && !(c.ritmo && !ult.ritmo)) {
    const que = `Llevas ${quieto} sesiones con ${L} sin sumar repeticiones`, s = sig(carga), m = carga.k === 'bw' ? null : ant(carga);
    if (E.rirConocido && E.rirMin >= 2) return s && carga.k !== 'banda' && carga.k !== 'bw' && caben(E.minReps + E.rirMin, carga, s) >= CFG.repsMin + 1 ? fin('estancado', s, CFG.repsMin, `${que} y te quedaban ${E.rirMin} o más. Prueba ${fmtCarga(s)} × ${CFG.repsMin} dejando una sin hacer.`, 'media', { plan: 'subir' }) : fin('estancado', carga, Math.min(hi, E.minReps + 2), `${que} y te quedaban ${E.rirMin} o más. Hoy llega a ${Math.min(hi, E.minReps + 2)}, dejando solo una sin hacer.`, 'media', { plan: 'exprimir' });
    if (m) { const r = Math.max(repsEn(carga, E.minReps + Math.max(0, E.rirMin ?? 0), m), Math.min(hi, E.minReps + 1)); return fin('estancado', m, r, `${que}. Baja a ${fmtCarga(m)} y completa ${prev} × ${hi} limpias; después vuelves a ${L} con más repeticiones.`, 'media', { plan: 'bajar', descansoExtra: 0 }); }
    return fin('estancado', carga, Math.min(hi, E.minReps + 1), `${que}. Descansa ${CFG.descansoExtra} segundos más entre series y busca una repetición más en la primera.`, 'media', { plan: 'descansar', descansoExtra: CFG.descansoExtra, alternativa: ej.dif || null });
  }
  const [a, b, d] = mismas.slice(-3);
  if (d && a.ritmo === b.ritmo && b.ritmo === d.ritmo && menosReps(a, b, d) && !E.tope) return fin('revisar', carga, lo, `Tus dos últimas sesiones con ${L} rindieron menos. Mantén o baja, y revisa sueño, descanso y comida antes de subir.`, 'media');
  if (E.tope) {
    let racha = 0; for (let i = expos.length - 1; i >= 0; i--) { const v = evaluar(expos[i], hi, base); if (v.tope && mismaCarga(cargaPrincipal(expos[i].series), base) && !v.dolor && !v.mala && v.rirConocido && v.rirMin >= CFG.rirMinSubir) racha++; else break; }
    if (!E.rirConocido) return fin('comprobar', carga, hi, `Completaste ${E.n} series de ${hi} con ${L}, pero falta saber cuánto te sobraba. Repite y márcalo para decidir la subida.`, 'baja');
    if (E.rirMin < CFG.rirMinSubir) return fin('mantener', carga, hi, `Llegaste a ${hi} con ${L}, pero sin margen. Repítelo con al menos una de sobra antes de subir.`, 'alta');
    const s = sig(carga);
    if (!s) return fin('consolidar', carga, hi, ej.carga === 'bw' ? `Ya dominas ${hi} repeticiones. Baja más lento${ej.dif ? ' o prueba una variante más exigente' : ''}.` : `${L} es lo máximo disponible y ya lo dominas. Consolida: baja más lento o prueba otra variante.`, 'alta', { alternativa: ej.dif || null, maximo: true });
    if (c.energia === 'baja') return fin('mantener', carga, hi, `Ya podrías subir, pero hoy tienes poca energía. Repite ${L} y subimos la próxima.`, 'media');
    if (c.rechazo) return fin('mantener', carga, hi, `Mantienes ${L}, como elegiste.`, 'alta');
    const j = salto(carga, s), pide = Math.max(CFG.exposicionesParaSubir[nivel] ?? 2, E.sinTecnica ? 2 : 1, carga.k === 'banda' ? 2 : 1, j > CFG.saltoDesproporcionado || (exp && j !== null && caben(hi + E.rirMin, carga, s) < CFG.repsMin) ? CFG.exposicionesSaltoGrande : 1);
    if (racha < pide) return fin(j > CFG.saltoDesproporcionado ? 'consolidar' : 'mantener', carga, hi, `Muy bien: ${E.n} × ${hi} con ${L}. Repítelo ${pide - racha === 1 ? 'una sesión más' : `${pide - racha} sesiones más`} y probamos ${fmtCarga(s)}${j > CFG.saltoDesproporcionado ? `, porque es un salto del ${Math.round(j * 100)} %` : ''}.`, 'media');
    const porque = `Con ${L} ya completaste ${E.n} series de ${hi} ${veces(Math.min(racha, 9))} y te ${E.rirMin === 1 ? 'quedaba al menos una más' : `quedaban ${E.rirMin} o más`}.`;
    const otra = expos.filter(x => mismaCarga(cargaPrincipal(x.series), s)).at(-1), antes = otra ? evaluar(otra, hi, s).minReps : 0, ya = Math.max(lo, Math.min(hi, antes));
    if (j !== null && j > CFG.saltoRevision && antes < lo) return fin('comprobar_salto', s, lo, `${porque} El siguiente peso sube ${Math.round(j * 100)} %: haz una sola serie de prueba y decide.`, 'media', { prueba: true });
    return fin('subir', s, ya, `Prueba ${fmtCarga(s)} para ${ya}. ${porque}`, racha >= 2 ? 'alta' : 'media');
  }
  if (E.n < Math.max(CFG.seriesMin, Math.min(ult.previstas || 3, CFG.seriesMax))) return fin('comprobar', carga, masUna, `La última vez registraste ${E.n} de ${ult.previstas || 3} series con ${L}. Completa las series antes de subir.`, 'media');
  if (!E.rirConocido) return fin('comprobar', carga, masUna, `Repite ${L} y marca cuánto te sobra; así sabremos cuándo subir.`, 'baja');
  if (c.ritmo && !ult.ritmo) return fin('mantener', carga, Math.max(lo, Math.min(hi, E.minReps)), `La última vez hiciste ${E.minReps} con ${L}. Hoy descansas menos: repetir lo mismo ya es avanzar.`, 'media');
  return fin('mantener', carga, masUna, `La última vez tu serie más corta fue de ${E.minReps} con ${L}. Busca ${masUna} limpias.`, 'alta');
}
