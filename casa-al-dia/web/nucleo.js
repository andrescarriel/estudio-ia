/* Casa al día: reglas del inventario. Sin pantalla ni red, para poder probarlas solas.
   Cantidades en milésimas enteras; dinero en centavos enteros; nada de decimales binarios. */
(function (raiz) {
'use strict';

const DIA = 864e5, PANAMA = 5 * 36e5;               // Panamá: UTC-5 todo el año
const ENTRA = { PURCHASE: 1, GIFT_IN: 1, OTHER_IN: 1 };
const SALE = { CONSUMED: 1, WASTE: 1, GIFT_OUT: 1, RETURN: 1 };
const CUENTA = { COUNT: 1, INITIAL_COUNT: 1 };
const UNIDADES = ['package', 'piece', 'roll', 'g', 'kg', 'ml', 'l', 'lb'];
const TAMANOS = ['g', 'kg', 'ml', 'l', 'lb', 'oz'];
const FUENTES = ['manual', 'ai_photo', 'ai_text', 'lum_export', 'csv', 'other'];
const LIMITE = { filas: 500, texto: 262144, nombre: 120, doc: 240000 };
const AVISO = { recuentoViejo: 30, ventana: 90, cobertura: 14, horizonte: 7 };

/* ---------- números y fechas ---------- */
// '2', '1.5', '1,5' -> milésimas. undefined = no es un número claro.
function milli(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().replace(',', '.');
  if (/^\d{1,3},\d{3}$/.test(String(v).trim())) return undefined;     // 1,000: ¿mil o uno?
  const m = /^(\d{1,9})(?:\.(\d{1,6}))?$/.exec(s);
  if (!m) return undefined;
  const d = ((m[2] || '') + '000').slice(0, 3);
  if (m[2] && /[1-9]/.test(m[2].slice(3))) return undefined;           // más fino que una milésima
  return Number(m[1]) * 1000 + Number(d);
}
function centavos(v) {
  if (v === null || v === undefined || v === '') return null;
  const m = /^\$?\s*(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(String(v).trim());
  return m ? Number(m[1]) * 100 + Number(((m[2] || '') + '00').slice(0, 2)) : undefined;
}
const num = (m, dec = 2) => {
  const v = Math.round(m / 1000 * 10 ** dec) / 10 ** dec;
  return String(v);
};
const dinero = (c, cur) => (cur && cur !== 'USD' ? cur + ' ' : '$') + (c / 100).toFixed(2);
const dia = ms => Math.floor((ms - PANAMA) / DIA);                      // número de día en Panamá
const fechaISO = ms => new Date(ms - PANAMA).toISOString().slice(0, 10);
function deFecha(iso, ahora) {                                          // el día elegido en pantalla
  if (!/^\d{4}-\d\d-\d\d$/.test(iso || '') || fechaISO(ahora) === iso) return ahora;
  return Date.parse(iso + 'T12:00:00-05:00');
}
const mediana = a => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
};

/* ---------- textos e identidad ---------- */
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'en', 'y', 'a']);
const sinTilde = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function raizPalabra(w) {
  if (w.length < 4) return w;
  if (/ces$/.test(w)) return w.slice(0, -3) + 'z';
  if (/s$/.test(w)) w = w.slice(0, -1);
  return /[^aeiou]e$/.test(w) ? w.slice(0, -1) : w;
}
const palabras = s => sinTilde(s).replace(/[^a-z0-9ñ]+/g, ' ').trim().split(' ')
  .filter(w => w && !VACIAS.has(w)).map(raizPalabra);
const norma = s => palabras(s).join(' ');

// Nombres distintos para lo mismo. Solo sirven para PREGUNTAR o buscar; nunca unen por su cuenta.
const GRUPOS = ['papel higiénico,papel de baño,papel sanitario,papel toilet', 'cloro,blanqueador,lejía,clorox', 'detergente,jabón de ropa,detergente en polvo,detergente líquido,detergente de ropa',
  'lavaplatos,jabón de platos,jabón lavaplatos,detergente de platos', 'pasta de dientes,crema dental,pasta dental,dentífrico', 'champú,shampoo,shampu', 'yogur,yogurt,yoghurt', 'gaseosa,soda,refresco',
  'frijol,poroto,habichuela', 'banano,guineo', 'papel toalla,toalla de cocina,papel de cocina,toalla de papel', 'papel aluminio,aluminio', 'suavizante,suavitel', 'salsa de tomate,ketchup,catsup',
  'toalla sanitaria,toalla femenina', 'trapeador,mopa', 'crema de afeitar,espuma de afeitar', 'comida de perro,croquetas de perro,alimento de perro', 'comida de gato,croquetas de gato,alimento de gato'];
const SINONIMO = new Map(); GRUPOS.forEach((g, i) => g.split(',').forEach(n => SINONIMO.set(norma(n), i)));
const mismoGrupo = (a, b) => SINONIMO.has(a) && SINONIMO.get(a) === SINONIMO.get(b);

// Cortes de carne: muslo y alas nunca son lo mismo, y un corte tampoco es «pollo» a secas.
const CORTE = new Map(); ['ala,alas,alita', 'muslo,muslito', 'contramuslo', 'pierna,piernita', 'pechuga', 'chuleta', 'costilla,costillita', 'lomo,lomito', 'molida,molido', 'bistec,bistek', 'filete', 'hígado', 'milanesa', 'nugget', 'mollejas,molleja', 'cuello', 'patas,pata']
  .forEach(g => g.split(',').forEach(w => CORTE.set(norma(w), norma(g.split(',')[0]))));
const ANIMAL = new Set(['pollo', 'gallina', 'pavo', 'cerdo', 'puerco', 'res', 'carne', 'ternera', 'pescado', 'cordero'].map(norma));
const corte = n => { const w = n.split(' ').filter(x => CORTE.has(x)); return w.length && (n.split(' ').some(x => ANIMAL.has(x)) || w.length === n.split(' ').length) ? w.map(x => CORTE.get(x)).sort().join(' ') : ''; };
// El orden no importa: «pollo muslo» = «muslo de pollo»; «alitas de pollo» = «alas de pollo».
const ordenada = n => { const c = corte(n); return n.split(' ').map(w => c && CORTE.get(w) || w).sort().join(' '); };

function huella(texto) {                                                // cyrb53 con dos semillas
  const una = sem => {
    let a = 0xdeadbeef ^ sem, b = 0x41c6ce57 ^ sem;
    for (let i = 0; i < texto.length; i++) {
      const c = typeof texto === 'string' ? texto.charCodeAt(i) : texto[i];
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  };
  return una(7) + una(1301);
}

/* ---------- unidades ---------- */
const familia = u => u === 'package' ? 'envase' : u === 'piece' || u === 'roll' ? 'pieza'
  : u === 'g' || u === 'kg' || u === 'lb' ? 'g' : u === 'ml' || u === 'l' ? 'ml' : u;
const POR = { g: 1, kg: 1000, lb: 453.592, ml: 1, l: 1000 };
const aBase = (m, u) => POR[u] ? Math.round(m * POR[u]) : m;
// tamaño del envase en unidad base (milésimas de g, ml u oz); null = desconocido
const tamano = l => l.sv ? { v: aBase(l.sv, l.su), u: l.su === 'oz' ? 'oz' : familia(l.su) } : null;
const clave = l => {
  const t = tamano(l);
  return norma(l.name) + '|' + norma(l.brand) + '|' + (t ? t.v + t.u : '');
};
// «ARROZ BLANCO» de una factura -> «Arroz blanco»
const bonito = s => { if (s.length > 3 && s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(s)) s = s.toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
const deRollo = n => /papel|toalla|rollo|aluminio/.test(sinTilde(n));

const PLURAL = { unidad: 'unidades', pieza: 'piezas', rollo: 'rollos', galon: 'galones', carton: 'cartones' };
const plural = w => PLURAL[sinTilde(w)] || w + 's';
function cantidad(m, p) {                                               // «8 rollos», «1.5 kg»
  if (m === null || m === undefined) return 'sin cantidad';
  const u = p.u;
  if (u === 'g' && p.w === 'lb') return num(m / 453.592) + ' lb';
  if (u === 'g') return m >= 1e6 ? num(m / 1000) + ' kg' : num(m) + ' g';
  if (u === 'ml') return m >= 1e6 ? num(m / 1000) + ' L' : num(m) + ' ml';
  const w = u === 'roll' ? 'rollo' : u === 'piece' ? 'pieza' : p.w || 'unidad';
  return num(m) + ' ' + (m === 1000 ? w : plural(w));
}
const UTXT = { kg: 'kg', g: 'g', ml: 'ml', l: 'L', lb: 'lb', oz: 'oz' };
const tamanoTxt = l => l.sv ? num(l.sv) + ' ' + UTXT[l.su] : '';
const titulo = p => [p.name, p.brand, tamanoTxt(p)].filter(Boolean).join(' · ');

/* ---------- entender una línea escrita ---------- */
const NUMERO = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, medio: .5, media: .5 };
const NUM = '\\d+\\s*\\/\\s*\\d+|\\d+(?:[.,]\\d+)?|' + Object.keys(NUMERO).join('|');
const MED = 'kg|kgs|kilos?|kilogramos?|gr?s?|gramos?|lts?|l|litros?|ml|mililitros?|cc|lbs?|libras?|oz|onzas?';
const ENV = 'paquetes?|bolsas?|cajas?|botellas?|latas?|frascos?|potes?|tubos?|barras?|sobres?|bandejas?|cart[oó]n(?:es)?|gal[oó]n(?:es)?|rollos?|piezas?|unidad(?:es)?|unds?|tarros?|sacos?|botes?|envases?|pastillas?|garrafas?';
const medida = t => {
  t = sinTilde(t);
  return /^k/.test(t) ? 'kg' : /^(lb|libra)/.test(t) ? 'lb' : /^(ml|mili|cc)/.test(t) ? 'ml' : /^l/.test(t) ? 'l' : /^o/.test(t) ? 'oz' : 'g';
};
const valor = t => {
  t = sinTilde(t).trim();
  if (t in NUMERO) return NUMERO[t] * 1000;
  const f = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (f) return Number(f[2]) ? Math.round(f[1] / f[2] * 1000) : null;
  const m = milli(t); return m === undefined ? null : m;
};
function singular(w) {
  if (w.length < 4) return w;
  if (/ces$/i.test(w)) return w.slice(0, -3) + 'z';
  if (/ones$/i.test(w)) return w.slice(0, -4) + 'ón';
  if (/([aeou]r|[aeo]l|[aeiu]n)es$/i.test(w)) return w.slice(0, -2);
  return /[aeioué]s$/i.test(w) ? w.slice(0, -1) : w;
}
const uno = w => { const s = sinTilde(w); return /^galon/.test(s) ? 'galón' : /^carton/.test(s) ? 'cartón' : /^unidad|^und/.test(s) ? 'unidad' : s.replace(/s$/, ''); };

function lineaVacia(extra) {
  return Object.assign({ name: '', brand: null, q: null, u: 'package', w: null, sv: null, su: null, pk: null,
    bc: null, pl: null, price: null, exp: null, duda: false }, extra);
}
// Saca «946 ml», «500 g» o «12 rollos» de adentro de un nombre. Devuelve el nombre sin eso.
function sacarMedidas(l, s) {
  let m;
  if (!l.pk && (m = new RegExp('\\s(?:(?:x|×|de|con)\\s*)?(\\d+)\\s*(' + ENV + '|u)\\b', 'i').exec(' ' + s)) || (!l.pk && deRollo(s) && (m = /\s(\d+)\s*r\b/i.exec(' ' + s)))) {
    l.pk = Number(m[1]); s = (' ' + s).replace(m[0], ' ').trim();
  }
  if (!l.sv && (m = new RegExp('(?:^|\\s)(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s*(' + MED + ')\\b\\.?', 'i').exec(s))) {
    const v = milli(m[1]); if (v) { l.sv = v; l.su = medida(m[2]); }
    s = s.replace(m[0], ' ').trim();
  }
  return s;
}
// Verbos que abren otra frase aunque no haya pausa: «compré dos leches se acabó el cloro usé dos huevos».
const VERBOS = 'se acab(?:ó|o|aron)|ya no hay|ya no quedan?|no hay|no quedan?|no tengo|usé|usamos|gasté|gastamos|boté|botamos|tiré|tiramos|regalé|regalamos|compr[eé]|compramos|me regalaron|nos regalaron|me dieron|tengo|tenemos|quedan?|hay';
const SALIO = [[/^(?:me |nos )?(?:us[eé]|usamos|gast[eé]|gastamos|consum[ií]|consumimos)\s+/i, 'CONSUMED'], [/^(?:bot[eé](?!\s+de\s)|botamos|tir[eé]|tiramos|se da[ñn](?:ó|o|aron))\s+/i, 'WASTE'], [/^(?:regal[eé]|regalamos)\s+/i, 'GIFT_OUT']];
function entenderUno(txt) {
  let s = txt.trim().replace(/^[-•*·\s]+/, '').replace(/[.\s]+$/, '');
  if (!s) return null;
  const l = lineaVacia();
  let m;
  s = s.replace(/^(?:(?:eh+|em+|mm+|este|bueno|pues|a ver|ok(?:ay)?|entonces|tambi[eé]n|adem[aá]s|y)\s+)+(?=\S)/i, '');   // muletillas al hablar
  if (/^(?:eh+|em+|mm+|este|bueno|pues|a ver|ok(?:ay)?|entonces|tambi[eé]n|adem[aá]s|y)$/i.test(s)) return null;
  if ((m = /^(compr[eéo]|compramos|me regalaron|nos regalaron|me dieron|tengo|tenemos|hay|quedan?)\s+/i.exec(s))) { s = s.slice(m[0].length); l.verbo = true; if (/^[thq]/i.test(m[1])) l.hay = true; else l.llego = true; }
  for (const [re, t] of SALIO) if (re.test(s)) { s = s.replace(re, ''); l.t = t; l.verbo = true; }
  if ((m = /^(no hay|no quedan?|no tengo|ya no hay|se acab(?:ó|o|aron)|sin|nada de)\s+(?:el |la |los |las |m[aá]s )?/i.exec(s))) { l.q = 0; l.fin = true; l.verbo = true; s = s.slice(m[0].length); }
  s = s.replace(/^(?:el|la|los|las)\s+(?=\S)/i, '');
  if ((m = /\s*(?:por|a|en)?\s*\$\s*(\d+(?:[.,]\d{1,2})?)/i.exec(s))) { l.price = centavos(m[1]) ?? null; s = s.replace(m[0], ' ').trim(); }
  if ((m = /\s+marca\s+(.+)$/i.exec(s))) { s = s.slice(0, m.index); l.brand = sacarMedidas(l, m[1].trim()) || null; }
  if ((m = new RegExp('^(?:(' + NUM + ')\\s+)?docenas?\\s+(?:de\\s+)?', 'i').exec(s))) {
    l.q = m[1] ? valor(m[1]) * 12 : 12000; l.u = 'piece'; s = s.slice(m[0].length);
  } else if (l.q === null && (m = new RegExp('^(' + NUM + ')(?:\\s*[x×](?=\\s)|(?=\\s|' + MED + '\\b))\\s*', 'i').exec(s))) {
    l.q = valor(m[1]); s = s.slice(m[0].length);
  }
  if (l.q !== null && l.q !== 0 && (m = new RegExp('^(' + MED + ')\\b\\.?\\s*(?:de\\s+)?(?=\\S)', 'i').exec(s))) {
    const u = medida(m[1]);
    if (u !== 'oz') { l.u = u; if (u === 'lb') l.w = 'lb'; s = s.slice(m[0].length); }
  } else if ((m = new RegExp('^(' + ENV + ')\\s+(?:de\\s+)?(?=\\S)', 'i').exec(s))) {
    const w = uno(m[1]);
    if (l.q === null) l.q = null;
    if (w === 'rollo') l.u = 'roll'; else if (w === 'pieza') l.u = 'piece'; else if (w !== 'unidad') l.w = w;
    s = s.slice(m[0].length);
    if (l.u === 'package' && (m = new RegExp('^(\\d+)\\s+(' + ENV + ')\\s+(?:de\\s+)?(?=\\S)', 'i').exec(s))) {   // paquete de 12 rollos de…
      l.pk = Number(m[1]); s = s.slice(m[0].length);
    }
  }
  s = sacarMedidas(l, s);
  if ((m = /(?:\s|^)[x×]?\s*(\d+)$/i.exec(s)) && s.length > m[0].length) {
    if (l.q === null) { l.q = Number(m[1]) * 1000; s = s.slice(0, m.index); }
    else if (/[x×]/i.test(m[0])) { l.pk = Number(m[1]); s = s.slice(0, m.index); }
  }
  if (l.pk !== null && l.pk < 2) l.pk = null;
  s = s.replace(/[()]/g, ' ').replace(/\s+/g, ' ').replace(/\s+(de|del|con)$/i, '').replace(/^(de|del)\s+/i, '').trim();
  if (l.q !== null && l.q > 1000 && l.u === 'package' && !l.w) s = bonito(s).replace(/^\S+/, singular);
  l.name = bonito(s).slice(0, LIMITE.nombre);
  return l.name ? l : null;
}
// Dictado sin pausas: «dos arroces tres atunes un aceite» -> corta antes de cada número que abre otro producto.
const ESCRITO = NUM.split('|').slice(2).join('|');
const FIJOS = /(dos pinos|tres leches|siete granos|cinco estrellas|tres estrellas)/gi;
function cortarDictado(t) {
  const re = new RegExp('(\\S+)\\s+(?=(?:\\d+(?:[.,]\\d+)?|' + ESCRITO + ')\\s+(?!(?:' + MED + '|' + ENV + '|docenas?)(?:\\s+(?!de\\s)|$))[a-zñáéíóú]{3,})', 'gi');
  return t.split(/([\n,;])/).map(p => {
    if (!new RegExp('^\\s*(?:[a-zñáéíóú]+\\s+)?(?:\\d+|' + ESCRITO + ')\\s+[a-zñáéíóú]', 'i').test(p)) return p;
    return p.replace(FIJOS, x => x.replace(' ', '\u0002')).replace(re, (m, w) => new RegExp('^(?:de|del|x|×|por|con|y|a|o|no|hay|tengo|compr[eé]|compramos|us[eé]|bot[eé]|regalaron|dieron|quedan?|\\d+|' + ESCRITO + ')$', 'i').test(w) ? m : w + ', ').replace(/\u0002/g, ' ');
  }).join('');
}
// Texto copiado de una factura: fuera totales, impuestos y pagos; el último monto es el precio.
const esFactura = t => /^\s*(?:sub\s*-?\s*total|total|itbms|iva)\b.*\d/im.test(t) && t.trim().split('\n').length > 2;
const RUIDO = /^(?:sub\s*-?\s*total|total|gran total|itbms|iva|impuesto|descuento|cambio|vuelto|efectivo|visa|master|clave|yappy|tarjeta|pago|saldo|ruc|dv|factura|fecha|hora|caja\b|cajer|cliente|cedula|direccion|tel|sucursal|gracias|autoriz|aprob|puntos|cufe|items?|articulos?|cant)/;
function leerFactura(t) {
  const lineas = []; let sin = false;
  for (const x of t.split('\n')) {
    let s = x.trim(), m, q = null, price = null; if (!s || RUIDO.test(sinTilde(s)) || !/[a-z]{3}/i.test(s) || !/\d/.test(s)) continue;
    if ((m = /\s\$?(\d+[.,]\d\d)(?:\s*[A-Z*]{1,2})?$/.exec(s))) { price = centavos(m[1]); s = s.slice(0, m.index).trim(); } else continue;
    if ((m = /\s(\d+(?:[.,]\d+)?)\s*[x×@]\s*\$?\d+[.,]\d\d$/i.exec(s))) { q = milli(m[1]); s = s.slice(0, m.index).trim(); } else s = s.replace(/\s\$?\d+[.,]\d\d$/, '').trim();
    s = s.replace(/^\d{6,14}\s+/, ''); const l = entenderUno(s); if (!l) continue;
    if (q) l.q = q; else if (l.q === null) { l.q = 1000; sin = true; }
    l.price = price; delete l.verbo; lineas.push(l);
  }
  return { modo: 'intake', tipo: 'purchase', lineas, supuse: sin };
}
// ¿Conviene pedir ayuda a la IA? Solo si quedó un número o demasiadas palabras dentro de un nombre.
const enredado = r => !r.key && r.lineas.some(l => l.name.split(' ').length > 6 || new RegExp('(?:^|\\s)(?:\\d+(?:[.,]\\d+)?|' + ESCRITO.replace(/\|?una?\b|\|?uno\b/g, '').replace(/^\|/, '') + ')\\s', 'i').test(l.name.replace(FIJOS, '') + ' '));
function entenderTexto(texto) {
  let t = String(texto).replace(/\r/g, '').replace(new RegExp('([^\\s,;.]+)[ \\t]+(?=(?:' + VERBOS + ')\\s)', 'gi'), (m, w) => /^(?:no|ya|me|nos|se|y|e|que|lo|la|le|les|los|las)$/i.test(w) ? m : w + ', ');
  t = cortarDictado(t);
  const res = { modo: null, tipo: null, lineas: [] };
  const ini = sinTilde(t.trim());
  if (/^(me|nos) (regal|dieron)/.test(ini)) { res.modo = 'intake'; res.tipo = 'gift'; }
  else if (/^compr/.test(ini)) { res.modo = 'intake'; res.tipo = 'purchase'; }
  else if (/^(tengo|tenemos|hay|queda)/.test(ini)) res.modo = 'count';
  let limpio = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i], entre = /\d/.test(t[i - 1] || '') && /\d/.test(t[i + 1] || '');
    limpio += c === ';' || (c === ',' && !entre) ? '\u0001' : c === '.' && /\s/.test(t[i + 1] || '') ? '\n' : c;
  }
  limpio = limpio.replace(new RegExp('\\s+y\\s+(?=(?:' + NUM + '|el|la|los|las)\\s|no hay\\s|se acab|us[eé]\\s|bot[eé]\\s|compr[eé]\\s|(?:' + VERBOS + ')\\s)', 'gi'), '\u0001');
  for (const frase of limpio.split('\n')) {                              // «usé 2 huevos y 1 leche»: el verbo vale para toda la frase
    let antes = null;
    for (const parte of frase.split('\u0001')) {
      const l = entenderUno(parte); if (!l) continue;
      if (!l.verbo && antes) { if (antes.t) l.t = antes.t; else if (antes.fin) { if (l.q === null) { l.fin = true; l.q = 0; } } else if (antes.hay) l.hay = true; }
      if (l.verbo) antes = l; delete l.verbo; res.lineas.push(l);
    }
  }
  const llego = res.lineas.some(l => l.llego); res.lineas.forEach(l => { delete l.llego; });
  // «compré 2 leches, quedan 3 rollos»: es una compra, y cada «quedan» lleva su propio recuento (hay).
  if (llego) { res.modo = 'intake'; res.tipo = res.tipo || 'purchase'; }
  else if (res.lineas.length && res.lineas.every(l => l.fin || l.t || l.hay)) { res.modo = 'count'; res.salio = res.lineas.every(l => l.fin || l.t); }
  return res;
}

/* ---------- contrato JSON v1 ---------- */
const texto = (v, max) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
const fechaReal = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return null;
  const d = new Date(v + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === v ? v : null;
};
class Malo extends Error {}

function leerItem(it, op) {                                              // -> {l} o {error}
  if (!it || typeof it !== 'object' || Array.isArray(it)) return { error: 'No es un producto.' };
  const l = lineaVacia();
  l.name = texto(it.name, LIMITE.nombre) || '';
  if (!l.name) return { error: 'Falta el nombre.' };
  if (typeof it.name === 'string' && it.name.trim().length > LIMITE.nombre) return { error: 'El nombre es demasiado largo.' };
  l.name = bonito(l.name);
  l.brand = texto(it.brand, 60); l.pl = texto(it.location, 40); l.bc = /^\d{6,14}$/.test(String(it.barcode ?? '')) ? String(it.barcode) : null;
  const uq = it.quantity_unit ?? 'package';
  if (!UNIDADES.includes(uq)) return { error: 'Unidad desconocida: ' + String(uq).slice(0, 20) + '.' };
  l.u = uq; if (uq === 'lb') l.w = 'lb';
  const q = milli(it.quantity);
  if (q === undefined) return { error: 'La cantidad no es un número claro: ' + String(it.quantity).slice(0, 20) + '.' };
  if (q === 0 && op === 'intake') return { error: 'Una compra no puede ser de cero.' };
  l.q = q;
  const sv = milli(it.content_value);
  if (sv === undefined) return { error: 'El tamaño no es un número claro.' };
  if (sv) {
    if (!TAMANOS.includes(it.content_unit)) return { error: 'El tamaño necesita su medida (g, kg, ml, l).' };
    l.sv = sv; l.su = it.content_unit;
  }
  if (it.units_per_pack !== null && it.units_per_pack !== undefined && it.units_per_pack !== '') {
    const pk = Number(it.units_per_pack);
    if (!Number.isInteger(pk) || pk < 1 || pk > 1000) return { error: 'Las unidades por paquete deben ser un número entero.' };
    l.pk = pk > 1 ? pk : null;
  }
  const pr = centavos(it.price_total);
  if (pr === undefined) return { error: 'El precio no es un número claro.' };
  l.price = pr;
  if (it.expires_on !== null && it.expires_on !== undefined && it.expires_on !== '') {
    l.exp = fechaReal(it.expires_on); if (!l.exp) return { error: 'El vencimiento debe ser AAAA-MM-DD.' };
  }
  const corto = sacarMedidas(l, l.name).replace(/\s+(de|del|con|x)$/i, '').trim(); if (corto) l.name = bonito(corto);   // «CLORO 946ML» en una factura
  l.duda = it.needs_review === true && q !== null;
  return { l };
}
function leerContrato(o, ahora) {
  if (!o || typeof o !== 'object') throw new Malo('No reconozco este contenido.');
  if (Array.isArray(o)) o = { schema_version: 1, items: o };
  if (o.schema_version !== 1) throw new Malo('Este archivo no es de la versión 1 del formato.');
  if (o.operation !== undefined && !['intake', 'count'].includes(o.operation)) throw new Malo('No sé si es una compra o lo que tienes.');
  if (!Array.isArray(o.items) || !o.items.length) throw new Malo('No trae ningún producto.');
  if (o.items.length > LIMITE.filas) throw new Malo('Trae más de ' + LIMITE.filas + ' productos. Divídelo en partes.');
  const r = { modo: o.operation || null, tipo: ['purchase', 'gift', 'other'].includes(o.intake_type) ? o.intake_type : null,
    src: FUENTES.includes(o.source) ? o.source : 'other', ext: texto(o.external_id, 100), at: null,
    cur: /^[A-Z]{3}$/.test(o.currency || '') ? o.currency : null, lineas: [], malas: [] };
  if (o.occurred_at !== undefined && o.occurred_at !== null) {
    const s = String(o.occurred_at), ms = fechaReal(s) ? deFecha(s, ahora) : /^\d{4}-\d\d-\d\dT/.test(s) ? Date.parse(s) : NaN;
    if (isNaN(ms) || ms < Date.UTC(2000, 0)) throw new Malo('La fecha del archivo no es válida.');
    if (ms > ahora + DIA) throw new Malo('La fecha del archivo está en el futuro.');
    r.at = Math.min(ms, ahora);
  }
  o.items.forEach((it, i) => { const x = leerItem(it, o.operation); x.error ? r.malas.push({ n: i + 1, error: x.error, item: it }) : r.lineas.push(x.l); });
  r.key = 'imp-' + huella(JSON.stringify([r.modo, r.tipo, r.src, r.ext, o.occurred_at ?? null, r.cur,
    r.lineas.map(l => [l.name, l.brand, l.q, l.u, l.sv, l.su, l.pk, l.bc, l.pl, l.price, l.exp])]));
  return r;
}

/* ---------- CSV ---------- */
const COLUMNAS = { name: ['nombre', 'producto', 'descripcion', 'articulo', 'name', 'item'], quantity: ['cantidad', 'cant', 'quantity', 'qty'],
  quantity_unit: ['unidad', 'unidad cantidad', 'quantity unit', 'unit'], content_value: ['tamano', 'gramaje', 'contenido', 'presentacion', 'content value', 'size'],
  content_unit: ['unidad tamano', 'unidad contenido', 'content unit'], brand: ['marca', 'brand'],
  units_per_pack: ['unidades por paquete', 'units per pack'], location: ['ubicacion', 'lugar', 'location'],
  price_total: ['precio total', 'total', 'importe', 'monto', 'price total', 'amount'], fecha: ['fecha', 'fecha de compra', 'date'], currency: ['moneda', 'currency'],
  expires_on: ['vencimiento', 'vence', 'expires on'], barcode: ['codigo', 'codigo de barras', 'barcode'] };
const UCSV = { paquete: 'package', paquetes: 'package', unidad: 'package', unidades: 'package', envase: 'package', pieza: 'piece', piezas: 'piece',
  rollo: 'roll', rollos: 'roll', litro: 'l', litros: 'l', kilo: 'kg', kilos: 'kg', gramos: 'g', libra: 'lb', libras: 'lb', lt: 'l' };
function filasCSV(t, sep) {
  const filas = []; let f = [], c = '', com = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (com) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') com = false; else c += x; }
    else if (x === '"' && !c) com = true;
    else if (x === sep) { f.push(c); c = ''; }
    else if (x === '\n') { f.push(c); filas.push(f); f = []; c = ''; }
    else if (x !== '\r') c += x;
  }
  f.push(c); filas.push(f);
  return filas.filter(r => r.some(v => v.trim()));
}
const limpiaCol = s => sinTilde(s).replace(/[_\s]+/g, ' ').trim();
function columnasCSV(t) {
  const cab = t.split('\n')[0] || '';
  const sep = ['|', ';', '\t', ','].sort((a, b) => cab.split(b).length - cab.split(a).length)[0];
  const nombres = (filasCSV(cab, sep)[0] || []).map(limpiaCol), idx = {};
  for (const k in COLUMNAS) { const i = nombres.findIndex(n => COLUMNAS[k].includes(n)); if (i >= 0) idx[k] = i; }
  return idx.name !== undefined && idx.quantity !== undefined ? { sep, idx } : null;
}
// «12 rollos», «3 lb», «500 g», «6 x 355 ml»: la gente y las IA escriben la medida junto al número.
const VACIO = /^(?:[-–—?.]+|n\/?[ad]|null|ningun[oa]|no se(?: sabe| ve)?|sin marca|desconocid[oa])$/;
function celdas(o) {
  for (const k in o) if (o[k] && VACIO.test(sinTilde(o[k]).trim())) o[k] = null;
  let m;
  if (o.quantity && (m = new RegExp('^(' + NUM + ')\\s*([a-zñáéíóú]+)\\.?$', 'i').exec(o.quantity)) || (o.quantity && (m = new RegExp('^(' + Object.keys(NUMERO).join('|') + ')$', 'i').exec(o.quantity)))) {
    const v = valor(m[1]), u = m[2] || 'unidad';
    if (/^docenas?$/i.test(u)) { o.quantity = String(v * 12 / 1000); o.quantity_unit = o.quantity_unit || 'piece'; }
    else if (new RegExp('^(?:' + MED + ')$', 'i').test(u) && medida(u) !== 'oz') { o.quantity = String(v / 1000); o.quantity_unit = medida(u); }
    else if (new RegExp('^(?:' + ENV + '|u|paq|pq)$', 'i').test(u)) { o.quantity = String(v / 1000); const w = uno(u); o.quantity_unit = w === 'rollo' ? 'roll' : w === 'pieza' ? 'piece' : 'package'; }
  }
  if (o.content_value && !/^[\d.,]+$/.test(o.content_value)) {
    let c = o.content_value;
    if ((m = /^(\d+)\s*[x×]\s*/i.exec(c))) { o.units_per_pack = o.units_per_pack || m[1]; c = c.slice(m[0].length); }
    if ((m = new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(' + MED + ')\\.?$', 'i').exec(c))) { o.content_value = m[1]; o.content_unit = medida(m[2]); }
    else if ((m = new RegExp('^(\\d+)\\s*(?:' + ENV + '|u)$', 'i').exec(c))) { o.units_per_pack = o.units_per_pack || m[1]; o.content_value = null; }
    else o.content_value = null;                                         // «grande», «familiar»: no es una medida
  }
  if (o.content_value && !o.content_unit) o.content_value = null;
  if (o.price_total) o.price_total = o.price_total.replace(/^(?:us\$|\$|b\/\.?|usd)\s*|\s*(?:usd|pab|\$)$/gi, '');
}
// Busca una tabla con «nombre» y «cantidad» aunque venga con saludo, bloque de código o texto alrededor.
function tablaDe(t) {
  const r = t.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n').map(x => /^\s*```/.test(x) ? '' : x), i = r.findIndex(x => columnasCSV(x));
  if (i < 0) return null;
  const sep = columnasCSV(r[i]).sep; let j = i + 1;
  if (sep === '|') while (j < r.length && r[j].includes('|')) j++; else j = r.length;
  const cab = r.slice(0, i).join('\n'), dato = re => { const m = re.exec(cab); return m ? m[1] : null; };
  return { t: r.slice(i, j).filter(x => !/^[\s|:+-]+$/.test(x)).join('\n'), fecha: dato(/fecha\W{1,6}(\d{4}-\d\d-\d\d)/i), ext: dato(/factura\W{1,6}(?:n[uú]mero\W+)?([\w-]*\d[\w-]*)/i) };
}
function leerCSV(t, ahora, de = {}) {
  const c = columnasCSV(t); if (!c) throw new Malo('La primera fila debe decir al menos «nombre» y «cantidad».');
  const filas = filasCSV(t, c.sep).slice(1);
  let cur = null;
  const items = filas.map(f => {
    const o = {}; for (const k in c.idx) { const v = (f[c.idx[k]] || '').trim(); o[k] = v || null; }
    celdas(o); for (const k of ['quantity_unit', 'content_unit']) if (o[k]) { const u = limpiaCol(o[k]); o[k] = UCSV[u] || u; }
    if (!o.quantity_unit) delete o.quantity_unit;
    if (o.currency) cur = cur || o.currency.toUpperCase();
    return o;
  });
  const fechas = [...new Set(items.map(o => fechaReal(String(o.fecha || '').slice(0, 10))).filter(Boolean))].sort(), f = fechas.length === 1 ? fechas[0] : de.fecha;
  const r = leerContrato({ schema_version: 1, source: 'csv', items, currency: cur || undefined, external_id: de.ext || undefined, occurred_at: f && fechaReal(f) && f <= fechaISO(ahora) ? f : undefined }, ahora);
  if (fechas.length > 1) r.fechas = fechas;
  r.malas.forEach(m => { m.n += 1; });                                  // número de fila del archivo
  // Precios en monedas distintas dentro del mismo archivo: no se mezclan.
  if (items.some(o => o.currency && o.currency.toUpperCase() !== cur)) throw new Malo('El archivo mezcla monedas. Sepáralo por moneda.');
  return r;
}
// Acepta lo que sea que la persona pegue: frase, JSON v1 o CSV.
function entender(t, ahora) {
  t = String(t || '').trim();
  if (!t) throw new Malo('Escribe al menos un producto.');
  if (t.length > LIMITE.texto) throw new Malo('Es demasiado largo. Divídelo en partes.');
  const j = t.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  const k = /"items"\s*:/.test(j) ? j.slice(j.indexOf('{'), j.lastIndexOf('}') + 1) : j;       // otra IA pudo saludar antes del JSON
  if (/^[{[]/.test(k)) {
    let o; try { o = JSON.parse(k); } catch (e) { throw new Malo('El JSON está incompleto o mal formado.'); }
    return leerContrato(o, ahora);
  }
  const tabla = tablaDe(t); if (tabla) return leerCSV(tabla.t, ahora, tabla);
  const fac = esFactura(t), r = fac ? leerFactura(t) : entenderTexto(t);
  if (!r.lineas.length) throw new Malo('No encontré ningún producto. Prueba con «2 arroces, 1 detergente».');
  if (r.lineas.length > LIMITE.filas) throw new Malo('Son más de ' + LIMITE.filas + ' productos. Divídelo en partes.');
  return Object.assign(r, { src: fac ? 'other' : 'manual', ext: null, at: null, cur: null, malas: [], key: fac ? 'imp-' + huella(t.replace(/\s+/g, ' ')) : null });
}

/* ---------- del historial a las existencias ---------- */
// regs: Map id -> registro (inmutables). fichas: Map id -> cambios que la persona hizo al producto.
function calcular(regs, fichas) {
  const docs = [...regs.entries()].map(([id, r]) => ({ id, r }))
    .sort((a, b) => a.r.rec - b.r.rec || (a.id < b.id ? -1 : 1));
  const memo = new Map();
  const activo = id => {                                                // deshacer se puede deshacer
    if (memo.has(id)) return memo.get(id);
    memo.set(id, true);
    const v = !regs.has('rev-' + id) || !activo('rev-' + id);
    memo.set(id, v); return v;
  };
  const prod = new Map(), igual = new Map(), alias = new Map(), barras = new Map(), llaves = new Map(), refs = new Map(), comprados = new Set();
  for (const { r } of docs) for (const l of r.lines || []) if (l.d && !prod.has(l.p))
    prod.set(l.p, Object.assign(lineaVacia(l.d), { id: l.p, ev: [], stock: null, contado: null, pend: false, raro: false, contadoAlguna: false }));
  const destino = id => { for (let i = 0; i < 9; i++) { const f = fichas.get(id); if (!f || !f.same || !prod.has(f.same)) break; id = f.same; } return id; };
  for (const [id, f] of fichas) {
    const p = prod.get(id); if (!p) continue;
    for (const k of ['name', 'brand', 'sv', 'su', 'pl', 'min', 'nr', 'pos', 'off', 'gen']) if (f[k] !== undefined) p[k] = f[k];
    if (f.same && destino(id) !== id) p.unido = destino(id);
  }
  // ¿El recuento de «o» hecho en «rec» abarcaba también a «x»? Solo si ya estaban unidos.
  const abarca = (x, o, rec) => { for (let i = 0; i < 9 && x !== o; i++) { const f = fichas.get(x); if (!f || !f.same || (f.sameAt || 0) > rec) return false; x = f.same; } return x === o; };
  for (const { id, r } of docs) {
    if (r.t === 'REVERSAL' || !activo(id)) continue;
    if (r.key) llaves.set(r.key, id);
    if (r.ext) refs.set(r.src + '|' + r.ext, id);
    (r.lst || []).forEach(x => comprados.add(x));
    (r.lines || []).forEach((l, i) => {
      const p = prod.get(destino(l.p)); if (!p) return;
      if (l.g && !(fichas.get(p.id) && fichas.get(p.id).gen === false)) p.gen = true;
      p.ev.push({ id, i, o: l.p, t: l.t || r.t, at: r.at, rec: r.rec, q: l.q, u: l.u, price: l.price ?? null, cur: r.cur || 'USD', exp: l.exp || null, src: r.src, varios: r.lines.length > 1 });
      if (l.al) alias.set(l.al, p.id);
      if (l.bc) barras.set(l.bc, p.id);
    });
  }
  for (const p of prod.values()) {
    if (p.unido) { p.visible = false; continue; }
    p.ev.sort((a, b) => a.at - b.at || a.rec - b.rec || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.i - b.i));
    if (p.gen) p.brand = null;                                          // «todas las marcas juntas»
    const partes = new Map(), pone = (o, v) => { partes.set(o, v); p.stock = [...partes.values()].reduce((a, b) => a + b, 0); }, origenes = [...new Set(p.ev.map(e => e.o))];
    for (const e of p.ev) {
      if (e.q !== null && e.q !== 0 && familia(e.u) !== familia(p.u)) { p.raro = true; e.saldo = p.stock; continue; }
      if (e.q === null) p.pend = true;                                  // desconocido no es cero ni suma
      else if (CUENTA[e.t]) { for (const x of origenes) if (x !== e.o) abarca(x, e.o, e.rec) ? partes.delete(x) : (e.parcial = true); pone(e.o, e.q); p.contado = e.at; p.pend = false; p.raro = false; }
      else if (ENTRA[e.t]) pone(e.o, (partes.get(e.o) ?? 0) + e.q);
      else if (SALE[e.t]) { pone(e.o, (partes.get(e.o) ?? 0) - e.q); if (p.stock < 0) p.raro = true; }
      e.saldo = p.stock;
    }
    const ult = p.ev.reduce((m, e) => Math.max(m, e.rec), 0);
    p.visible = p.ev.length > 0 && !(p.off && p.off >= ult);
    p.k = clave(p);
    if (p.ev.length) igual.set(p.k, p.id);
  }
  const lista = [...prod.values()].filter(p => p.visible).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return { prod, lista, igual, alias, barras, llaves, refs, comprados, activo, docs, destino };
}

/* ---------- ¿es un producto que ya tengo? ---------- */
const cabe = (a, b) => !a || !b || a === b;
function unaLetra(a, b) {                                               // una letra de diferencia
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } }
  return d + (a.length - i) + (b.length - j) <= 1;
}
function buscarPar(l, est) {
  const t = tamano(l), ts = t && t.v + t.u, mk = norma(l.brand), nm = norma(l.name), pw = nm.split(' ');
  const chocan = p => { const x = tamano(p); return !cabe(ts, x && x.v + x.u) || !cabe(mk, norma(p.brand)); };
  const vivo = id => { const p = id && est.prod.get(est.destino(id)); return p && p.ev.length && !p.unido ? p : null; };
  const b = l.bc && vivo(est.barras.get(l.bc)); if (b && !chocan(b)) return { como: 'igual', p: b };
  const k = clave(l), e = vivo(est.igual.get(k)) || vivo(est.alias.get(k)); if (e) return { como: 'igual', p: e };
  const on = ordenada(nm), cn = corte(nm), cand = [], otraMarca = [], nb = norma(l.name + ' ' + (l.brand || '')).split(' ').sort().join(' ');
  const empieza = (a, b) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));   // «hig» = higiénico
  for (const p of est.prod.values()) {
    if (!p.ev.length || p.unido) continue;
    const pn = p.nn === undefined ? (p.nn = norma(p.name)) : p.nn;
    if (chocan(p)) { const x = tamano(p); if (pn === nm && p.visible && cabe(ts, x && x.v + x.u)) otraMarca.push(p); continue; }
    const cp = corte(pn); if (cp !== cn && (cn || !nm)) continue;            // cortes distintos: ni se unen ni se pregunta
    if (ordenada(pn) === on) { const x = tamano(p); if (!ts === !x && !mk === !norma(p.brand)) return { como: 'igual', p }; }
    if (p.gen && pn === nm) return { como: 'igual', p };                 // ya dijo que cualquier marca es lo mismo
    if (p.brand && norma(p.name + ' ' + p.brand).split(' ').sort().join(' ') === nb && !ts === !p.sv) return { como: 'igual', p };   // «cloro clorox» = Cloro, marca Clorox
    if (pn === nm) { cand.push([0, p]); continue; }
    const qw = pn.split(' ');
    const cabeEn = (a, b) => a.every(w => b.some(v => empieza(w, v)));
    if (mismoGrupo(pn, nm) || ordenada(pn) === on || (cn && cn === cp && (cabeEn(qw, pw) || cabeEn(pw, qw))) || (p.brand && norma(p.brand) === nm)) cand.push([1, p]);
    else if (empieza(qw[0], pw[0]) && Math.min(qw[0].length, pw[0].length) > (qw[0] === pw[0] ? 0 : 3) && (cabeEn(qw, pw) || cabeEn(pw, qw))) cand.push([1, p]);
    else if (unaLetra(pn, nm)) cand.push([2, p]);
  }
  if (!cand.length) return otraMarca.length === 1 && est.lista.filter(p => p.nn === nm).length === 1 ? { como: 'marca', op: otraMarca } : { como: 'nuevo', cerca: est.lista.find(p => p.nn === nm) };
  cand.sort((a, b) => a[0] - b[0] || Number(b[1].visible) - Number(a[1].visible));
  return { como: 'duda', op: cand.slice(0, 3).map(c => c[1]) };
}

/* ---------- revisión antes de guardar ---------- */
// Pasa la cantidad de la línea a la unidad en que se lleva el producto. pide = pregunta que falta.
function convertir(l, p) {
  if (!p) {
    if (l.u === 'package' && l.pk > 1) return { u: deRollo(l.name) ? 'roll' : 'piece', q: l.q === null ? null : l.q * l.pk };
    const f = familia(l.u);
    return { u: f === 'g' || f === 'ml' ? f : l.u, q: l.q === null ? null : aBase(l.q, l.u) };
  }
  const de = familia(l.u), a = familia(p.u);
  if (l.q === null || l.q === 0) return { u: p.u, q: l.q };
  if (de === a) return { u: p.u, q: aBase(l.q, l.u) };
  if (de === 'envase' && a === 'pieza') return l.pk ? { u: p.u, q: l.q * l.pk } : { u: p.u, q: null, pide: 'pack' };
  if (de === 'envase') { const t = tamano(l) || tamano(p); if (t && t.u === a) return { u: p.u, q: Math.round(l.q * t.v / 1000) }; }
  return { u: p.u, q: null, pide: 'unidad' };
}
const TOPE = { envase: 100e3, pieza: 500e3, g: 100e6, ml: 200e6 };
// Marca cada línea con su destino (l.r) y, si hace falta, UNA pregunta (l.r.ask).
function revisar(lineas, modo, est, at) {
  const enLote = new Map(), res = { nuevos: 0, tuyos: 0, preguntas: 0, sin: 0, tarde: 0 };
  for (const l of lineas) {
    const r = l.r = { ask: null };
    if (!l.name.trim()) { r.ask = 'nombre'; res.preguntas++; continue; }
    if (l.mal) { r.ask = 'numero'; res.preguntas++; continue; }
    const par = l.pick && l.pick !== 'nuevo' ? { como: 'igual', p: est.prod.get(l.pick) } : buscarPar(l, est);
    r.par = par;
    let p = l.pick === 'nuevo' ? null : par.como === 'igual' ? par.p : null;
    const t = tamano(l);
    if (t && t.v > 25e6 && t.u !== 'oz' && !l.okTam) r.ask = 'tamano';
    else if (par.como === 'duda' && l.pick !== 'nuevo') r.ask = 'mismo';
    else if (par.como === 'marca' && l.pick !== 'nuevo') r.ask = 'marca';
    const k = clave(l);
    r.p = p; r.id = p ? p.id : 'p-' + huella(ordenada(norma(l.name)) + k.slice(k.indexOf('|')));
    if (!p && est.prod.has(r.id)) r.id = l.idn || (l.idn = r.id + '-' + azar(5));   // «no es ese»: otro producto con el mismo nombre
    const previo = enLote.get(r.id);
    const c = convertir(l, p || (previo && previo.def));
    r.q = c.q; r.u = c.u; r.nuevo = !p;
    const ref = p || (previo && previo.def) || { u: c.u, w: l.w };
    r.ref = ref;
    if (!r.ask && l.t && !p) r.ask = 'noesta';
    if (!r.ask && !l.t && !l.fin && !l.hay && modo === 'intake' && l.q === 0) r.ask = 'cero';
    if (!r.ask && c.pide) r.ask = c.pide;
    if (!r.ask && c.q !== null && c.q > TOPE[familia(c.u)] && !l.okCant) r.ask = 'mucho';
    if (!r.ask && l.t && (!c.q || p.raro || p.stock === null || c.q > p.stock)) r.ask = 'sobra';
    if (!r.ask && l.duda) r.ask = 'duda';
    if (!r.ask && previo && modo === 'count' && !l.dup && !l.t) r.ask = 'repetido';
    if (!previo) enLote.set(r.id, { def: p ? p : definicion(l, c.u) });
    if (r.ask) res.preguntas++;
    if (l.q === null) res.sin++;
    r.nuevo ? (previo ? 0 : res.nuevos++) : res.tuyos++;
    r.tarde = !!(p && p.contado !== null && p.contado > at); if (r.tarde) res.tarde++;
    r.antes = p ? (p.raro ? null : p.stock) : null;
    r.despues = r.q === null ? null : r.tarde ? p.stock  : l.t ? (r.antes ?? 0) - r.q : modo === 'count' || l.fin || l.hay ? r.q : p && p.raro ? null : (r.antes ?? 0) + r.q;
    r.sello = p ? p.ev.length + '/' + p.stock : '';
  }
  return res;
}
function definicion(l, u) {
  const d = { name: l.name.trim(), u };
  for (const k of ['brand', 'w', 'sv', 'su', 'pk', 'bc', 'pl']) if (l[k]) d[k] = l[k];
  if (u !== 'package' && u !== 'g') delete d.w;
  return d;
}
function azar(n) {
  const a = '23456789abcdefghjkmnpqrstuvwxyz'; let s = '';
  const b = new Uint8Array(n); (raiz.crypto || require('crypto').webcrypto).getRandomValues(b);
  b.forEach(x => { s += a[x % a.length]; }); return s;
}
const TIPO = { purchase: 'PURCHASE', gift: 'GIFT_IN', other: 'OTHER_IN' };
// Una confirmación = un solo documento. Así se guarda todo o nada.
// ¿Se contó hoy algo de lo que ahora llega? Entonces la compra pudo estar ya en la despensa contada.
function contadoAntes(rev, at) {
  if (rev.modo !== 'intake' || rev.orden) return [];
  const l = rev.lineas.filter(x => { const p = x.r && x.r.p; if (!p || x.t || x.fin || x.hay || x.r.ask || p.contado === null || p.contado > at || dia(p.contado) !== dia(at)) return false;
    const e = p.ev.filter(y => CUENTA[y.t] && y.at === p.contado).pop(); return !!e && e.q > 0; });
  return l.length >= (rev.src === 'manual' ? 3 : 1) ? l.map(x => x.r.p) : [];
}
function armar(rev, est, ahora) {
  const s = revisar(rev.lineas, rev.modo, est, rev.at);
  if (s.preguntas) throw new Malo('Falta responder ' + s.preguntas + (s.preguntas === 1 ? ' pregunta.' : ' preguntas.'));
  if (!rev.lineas.length) throw new Malo('No hay productos para guardar.');
  const vistos = new Map(), lines = [];
  for (const l of rev.lineas) {
    const r = l.r, ya = vistos.get(r.id);
    if (ya && rev.modo === 'count' && !l.t) {                                   // repetido en un recuento: sumar o dejar uno
      if (l.dup === 'sumar' && r.q !== null) ya.q = (ya.q ?? 0) + r.q;
      continue;
    }
    const o = { p: r.id, q: r.q, u: r.u, al: clave(l), oq: l.q, ou: l.u };
    for (const k of ['sv', 'su', 'pk', 'bc', 'pl', 'exp']) if (l[k]) o[k] = l[k];
    if (l.t) o.t = l.t; else if ((l.fin || l.hay) && rev.modo === 'intake') o.t = 'COUNT';
    if (l.g && l.pick === r.id) o.g = 1;
    if (rev.modo === 'intake' && !o.t && l.price !== null) o.price = l.price;
    if (r.nuevo && !ya) o.d = definicion(l, r.u);
    if (!ya && !l.t) vistos.set(r.id, o);
    lines.push(o);
  }
  const doc = { v: 1, t: rev.modo === 'count' ? 'COUNT' : TIPO[rev.tipo] || 'PURCHASE', at: Math.min(rev.at, ahora), rec: ahora, src: rev.src || 'manual', lines };
  if (rev.modo === 'intake') doc.cur = rev.cur || 'USD';
  if (rev.key) doc.key = rev.key;
  if (rev.ext) doc.ext = rev.ext;
  if (rev.lst && rev.lst.length) doc.lst = rev.lst;
  if (JSON.stringify(doc).length > LIMITE.doc) throw new Malo('Es demasiado para guardarlo de una vez. Divídelo en partes.');
  return doc;
}
// El mismo archivo produce el mismo identificador: guardarlo dos veces no suma dos veces.
function identificador(rev, regs) {
  if (!rev.key) return 'r-' + azar(14);
  let id = rev.key, n = 1; while (regs.has(id)) id = rev.key + '-' + (++n);
  return id;
}
function repetido(rev, est) {
  if (rev.key && est.llaves.has(rev.key)) return est.llaves.get(rev.key);
  return rev.ext && est.refs.get(rev.src + '|' + rev.ext) || null;
}
const movimiento = (t, p, q, ahora, extra) => Object.assign({ v: 1, t, at: ahora, rec: ahora, src: 'manual', lines: [{ p: p.id, q, u: p.u }] }, extra);
const reversion = (id, ahora) => ({ v: 1, t: 'REVERSAL', at: ahora, rec: ahora, src: 'manual', rev: id, lines: [] });

/* ---------- lo que se aprende ---------- */
function tramos(p) {                                                    // uso entre dos recuentos
  const ev = p.ev, fin = [];
  ev.forEach((e, i) => {                                                // recuentos seguidos (<12 h): vale el último
    if (!CUENTA[e.t] || e.q === null || e.parcial) return;
    const u = fin[fin.length - 1];
    if (u !== undefined && e.at - ev[u].at < DIA / 2) fin[fin.length - 1] = i; else fin.push(i);
  });
  const out = [];
  for (let k = 1; k < fin.length; k++) {
    const a = ev[fin[k - 1]], b = ev[fin[k]];
    let entra = 0, otras = 0, dudoso = false, desde = a.q === 0 ? null : a.at;
    for (let i = fin[k - 1] + 1; i < fin[k]; i++) {
      const e = ev[i];
      if (e.q === null) { dudoso = true; continue; }
      if (ENTRA[e.t]) { entra += e.q; if (desde === null) desde = e.at; }   // si empezó en cero, cuenta desde que volvió a haber
      else if (SALE[e.t] && e.t !== 'CONSUMED') otras += e.q;               // el uso ya está en la diferencia
    }
    if (desde === null) continue;                                       // no había nada que usar
    const uso = a.q + entra - otras - b.q, dias = (b.at - desde) / DIA;
    if (dias < 1) continue;
    out.push({ a: a.at, b: b.at, dias, uso, tasa: uso / dias, vale: !dudoso && uso >= 0, dudoso });
  }
  return out;
}
function aprender(p, ahora) {
  const tr = tramos(p), rec = tr.filter(t => t.vale && t.b >= ahora - AVISO.ventana * DIA);
  const compras = new Map(); let ultima = null;
  for (const e of p.ev) if (e.t === 'PURCHASE') { const d = dia(e.at); compras.set(d, (compras.get(d) || 0) + (e.q || 0)); ultima = e.at; }
  const dd = [...compras.keys()].sort((a, b) => a - b), saltos = dd.slice(1).map((d, i) => d - dd[i]);
  const r = { tramos: tr, buenos: rec.length, ultimaCompra: ultima, compras: dd.length, cada: mediana(saltos), saltos: saltos.length,
    suele: mediana([...compras.values()].filter(Boolean).slice(-5)), tasa: null, estado: 'aprendiendo', fecha: null, entre: null,
    preliminar: rec.length < 4, viejo: p.contado !== null && ahora - p.contado > AVISO.recuentoViejo * DIA };
  if (!rec.length) return r;
  const tasas = rec.map(t => t.tasa), cob = rec.reduce((s, t) => s + t.dias, 0);
  r.tasa = mediana(tasas); r.cobertura = cob;
  if (rec.length < 2 || cob < AVISO.cobertura) { r.estado = 'solo-tasa'; return r; }
  if (p.raro || p.pend || r.viejo) { r.estado = 'confirmar'; return r; }
  if (!r.tasa || p.stock === null || p.stock <= 0) { r.estado = 'solo-tasa'; return r; }
  let usado = 0; for (const e of p.ev) if (e.t === 'CONSUMED' && e.at >= p.contado && e.q) usado += e.q;
  const hasta = t => p.contado + (p.stock + usado) / t * DIA, pos = tasas.filter(t => t > 0);
  r.estado = 'fecha'; r.fecha = hasta(r.tasa); r.entre = [hasta(Math.max(...pos)), hasta(Math.min(...pos))];
  return r;
}
function porComprar(est, ahora) {
  const out = [], hay = new Map();
  for (const p of est.lista) if (!p.raro && p.stock > 0) hay.set(norma(p.name), (hay.get(norma(p.name)) || 0) + 1);
  const queda = p => (hay.get(norma(p.name)) || 0) > (!p.raro && p.stock > 0 ? 1 : 0);   // de otra marca o tamaño
  for (const p of est.lista) {
    if (p.nr || (p.pos && p.pos > ahora)) continue;
    const a = aprender(p, ahora); let por = null;
    if (!p.raro && !p.pend && p.stock === 0) por = 'cero';
    else if (!p.raro && p.stock !== null && p.min && p.stock <= p.min) por = 'poco';
    else if (a.estado === 'fecha' && a.fecha <= ahora + AVISO.horizonte * DIA) por = 'pronto';
    if (por && por !== 'poco' && queda(p)) por = null;
    if (por) out.push({ p, por, a });
  }
  const o = { cero: 0, poco: 1, pronto: 2 };
  return out.sort((x, y) => o[x.por] - o[y.por]);
}
// Pocos productos que vale la pena mirar hoy: sin cantidad, dudosos o frecuentes sin contar hace días.
function porContar(est, ahora, max) {
  const out = [];
  for (const p of est.lista) {
    if (p.nr) continue;
    const dias = p.contado === null ? 999 : (ahora - p.contado) / DIA, ult = p.ev[p.ev.length - 1];
    const compras = new Set(p.ev.filter(e => e.t === 'PURCHASE').map(e => dia(e.at))).size;
    let peso = 0;
    if (p.pend || p.raro) peso = 1000;
    else if (p.stock === 0) continue;
    else if (ahora - ult.at < 7 * DIA) continue;
    else if (compras >= 2 && dias > 7) peso = 100 + compras;
    else if (dias > AVISO.recuentoViejo) peso = 1;
    if (peso) out.push([peso, p]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, max || 3).map(x => x[1]);
}
function precios(p) {
  const out = [];
  for (const e of p.ev) if (e.t === 'PURCHASE' && e.price !== null && e.q) {
    const base = p.u === 'g' || p.u === 'ml', t = tamano(p);
    out.push({ at: e.at, total: e.price, cur: e.cur, unidad: base ? null : e.price / (e.q / 1000),
      medida: base ? e.price / (e.q / 1e6) : p.u === 'package' && t && t.u !== 'oz' ? e.price / (e.q / 1000 * t.v / 1e6) : null,
      por: base ? (p.u === 'g' ? 'kg' : 'L') : t ? (t.u === 'g' ? 'kg' : 'L') : null });
  }
  return out;
}
function gasto(est, dias, ahora) {
  const tot = {}; let con = 0, n = 0;
  for (const { id, r } of est.docs) {
    if (r.t !== 'PURCHASE' || !est.activo(id) || r.at < ahora - dias * DIA) continue;
    for (const l of r.lines) { if (l.t) continue; n++; if (l.price !== undefined && l.price !== null) { con++; tot[r.cur || 'USD'] = (tot[r.cur || 'USD'] || 0) + l.price; } }
  }
  return { tot, con, n };
}
function buscar(est, q) {
  const w = sinTilde(q).split(/\s+/).filter(Boolean).filter(x => !VACIAS.has(x)); if (!w.length) return est.lista;
  const nq = norma(q), r = est.lista.filter(p => { const t = sinTilde([p.name, p.brand, p.pl, tamanoTxt(p)].join(' ')), n = norma(p.name); return w.every(x => t.includes(x) || n.includes(raizPalabra(x))); });
  return r.length ? r : est.lista.filter(p => mismoGrupo(norma(p.name), nq));
}
// Lo de siempre: lo que se acabó y lo que más se registra, para tocar en vez de escribir.
const frecuentes = (est, max) => est.lista.filter(p => !p.nr).map(p => [(p.stock === 0 ? 50 : 0) + p.ev.filter(e => ENTRA[e.t]).length, p]).sort((a, b) => b[0] - a[0]).slice(0, max).map(x => x[1]);

/* ---------- llevarse los datos ---------- */
const mapa = m => Object.fromEntries([...m].sort((a, b) => a[0] < b[0] ? -1 : 1));
const copia = (regs, fichas, lista, ahora) => ({ app: 'casa-al-dia', copia: 1, creado: new Date(ahora).toISOString(), registros: mapa(regs), productos: mapa(fichas), lista: mapa(lista) });
const ID = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
const TIPOS = new Set([...Object.keys(ENTRA), ...Object.keys(SALE), ...Object.keys(CUENTA), 'REVERSAL']);
function leerCopia(t) {
  let o; try { o = JSON.parse(t); } catch (e) { throw new Malo('El archivo está incompleto o no es una copia.'); }
  if (!o || o.app !== 'casa-al-dia' || o.copia !== 1) throw new Malo('Este archivo no es una copia de Casa al día.');
  for (const c of ['registros', 'productos', 'lista']) {
    if (!o[c] || typeof o[c] !== 'object' || Array.isArray(o[c])) throw new Malo('A la copia le faltan partes.');
    for (const id in o[c]) if (!ID.test(id) || !o[c][id] || typeof o[c][id] !== 'object') throw new Malo('La copia tiene datos dañados.');
  }
  const ent = v => Number.isInteger(v);
  for (const id in o.registros) {
    const r = o.registros[id];
    const bien = TIPOS.has(r.t) && ent(r.at) && ent(r.rec) && Array.isArray(r.lines) && r.lines.length <= LIMITE.filas
      && r.lines.every(l => l && typeof l.p === 'string' && (l.q === null || (ent(l.q) && l.q >= 0)) && typeof l.u === 'string' && (l.t === undefined || TIPOS.has(l.t)) && (!l.d || typeof l.d.name === 'string'));
    if (!bien) throw new Malo('La copia tiene un movimiento dañado.');
  }
  return o;
}
const celda = v => { let s = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = filas => '\ufeff' + filas.map(f => f.map(celda).join(',')).join('\r\n');
const UN = u => u;
function csvInventario(est) {
  return csv([['nombre', 'cantidad', 'unidad', 'tamaño', 'unidad_tamaño', 'marca', 'ubicacion', 'ultimo_recuento', 'por_confirmar']]
    .concat(est.lista.map(p => [p.name, p.raro || p.stock === null ? '' : num(p.stock, 3), UN(p.u), p.sv ? num(p.sv, 3) : '', p.su, p.brand, p.pl, p.contado === null ? '' : fechaISO(p.contado), p.raro || p.pend ? 'si' : 'no'])));
}
function csvMovimientos(est) {
  const f = [['fecha', 'registrado', 'tipo', 'producto', 'cantidad', 'unidad', 'precio_total', 'moneda', 'vencimiento', 'fuente', 'referencia', 'deshecho', 'id']];
  for (const { id, r } of est.docs) for (const l of r.lines || []) {
    const p = est.prod.get(l.p);
    f.push([new Date(r.at).toISOString(), new Date(r.rec).toISOString(), l.t || r.t, p ? titulo(p) : l.p, l.q === null ? '' : num(l.q, 3), UN(l.u),
      l.price === undefined ? '' : (l.price / 100).toFixed(2), l.price === undefined ? '' : r.cur, l.exp, r.src, r.ext, est.activo(id) ? 'no' : 'si', id]);
  }
  return csv(f);
}

const N = { DIA, enredado, esFactura, contadoAntes, frecuentes, mismoGrupo, entenderUno, centavosTxt: c => c === null || c === undefined ? '' : (c / 100).toFixed(2), bonito, LIMITE, AVISO, UNIDADES, TAMANOS, ENTRA, SALE, CUENTA, Malo, milli, centavos, num, dinero, dia, fechaISO, deFecha, sinTilde, norma, clave, huella,
  familia, aBase, tamano, tamanoTxt, titulo, cantidad, plural, deRollo, lineaVacia, entenderTexto, leerContrato, leerCSV, entender, calcular, buscarPar, convertir, revisar,
  armar, identificador, repetido, movimiento, reversion, tramos, aprender, porComprar, porContar, precios, gasto, buscar, copia, leerCopia, csvInventario, csvMovimientos, azar };
if (typeof module !== 'undefined' && module.exports) module.exports = N; else raiz.Nucleo = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
