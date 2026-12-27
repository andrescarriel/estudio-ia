// Une src/ en un solo HTML autocontenido y genera las dos salidas con el mismo código:
//   dist/artefacto (para publicar en claude.ai) y dist/web (sitio estático portátil).
import { readFileSync as leer, writeFileSync as escribir, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = dirname(fileURLToPath(import.meta.url)), src = f => leer(join(R, 'src', f), 'utf8');
const ORDEN = ['config', 'catalogo', 'figuras', 'cargas', 'motor', 'plan', 'mapa', 'datos', 'almacen', 'nube', 'lector', 'ui-base', 'ui-entreno', 'ui-gym', 'ui-resto', 'principal'];
const v = n => 'M_' + n.replace(/-/g, '_');
const mod = n => {
  const nombres = []; let t = src(n + '.js');
  t = t.replace(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([\w-]+)\.js';?/gm, (_, l, m) => { if (ORDEN.indexOf(m) >= ORDEN.indexOf(n)) throw new Error(`${n} importa ${m} antes de tiempo`); return `const {${l.replace(/\bas\b/g, ':')}} = ${v(m)};`; });
  t = t.replace(/^import\s*\{[^}]*\}\s*from\s*'\.\/([\w-]+)\.js';?/gm, '');
  t = t.replace(/^export (const|let|function|async function) ([\w$]+)/gm, (_, k, x) => { nombres.push(x); return `${k} ${x}`; });
  t = t.replace(/; export const ([\w$]+)/g, (_, x) => { nombres.push(x); return `; const ${x}`; });
  if (/^\s*(import|export)\s/m.test(t)) throw new Error('Módulo sin convertir: ' + n);
  return `// ===== ${n}.js =====\nconst ${v(n)} = (() => {\n${t}\nreturn { ${nombres.join(', ')} };\n})();`;
};
// Fuentes incrustadas (subconjunto latino, licencia OFL): sin red, sin terceros y sin saltos al cargar.
const f64 = f => leer(join(R, 'src/fuentes', f)).toString('base64'), cara = (n, w, f) => `@font-face{font-family:"${n}";font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${f64(f)}) format("woff2")}`;
const fuentes = cara('Inter', '400 700', 'inter-400-700.woff2') + cara('Barlow Condensed', 700, 'barlow-condensed-700.woff2') + cara('Barlow Condensed', 800, 'barlow-condensed-800.woff2');
const js = ORDEN.map(mod).join('\n'), base = src('estilo.css'), claro = base.replace(/light-dark\((#\w+),#\w+\)/g, '$1');
// Navegadores sin light-dark() (iOS anterior a 17.5): reciben la versión clara completa.
if (claro.includes('light-dark(')) throw new Error('light-dark() sin respaldo');
const css = `${fuentes}\n${claro}\n@supports (color:light-dark(#fff,#000)){\n${base}}`;
const html = (extra = '') => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Entrenador de hipertrofia</title>
<meta name="claude:search" content="Entrenador de gimnasio para el celular en español. Propone sesiones según tiempo y equipo, muestra técnica ilustrada, registra cada serie, sugiere la siguiente carga y conserva el historial con exportación JSON. Pantallas azules y blancas con números grandes; también sirve como diario de pesas o planificador de rutinas.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1746d1">
${extra}<style>${css}</style></head><body><div id="app"><main><h1>Entrenador</h1><p>Abriendo tus datos…</p></main></div>
<script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
const OCR = existsSync(join(R, 'node_modules/tesseract.js')) ? { 'tesseract.min.js': 'tesseract.js/dist/tesseract.min.js', 'worker.min.js': 'tesseract.js/dist/worker.min.js', 'tesseract-core-simd-lstm.wasm.js': 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js' } : null;
for (const s of ['artefacto', 'web']) {
  const d = join(R, 'dist', s); mkdirSync(join(d, 'ocr'), { recursive: true });
  escribir(join(d, 'index.html'), s === 'web' ? html('<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icono.svg">\n').replace('</body>', "<script>if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{})</script></body>") : html());
  if (existsSync(join(R, 'demo/demo.json'))) copyFileSync(join(R, 'demo/demo.json'), join(d, 'demo.json'));
  if (OCR) { for (const [a, b] of Object.entries(OCR)) copyFileSync(join(R, 'node_modules', b), join(d, 'ocr', a));
    // Tesseract.js (5.1.1 y 7.0.0) usa los datos en vez del código al iniciar con idiomas en memoria.
    const w = join(d, 'ocr/worker.min.js'), t = leer(w, 'utf8'), malo = '"string"==typeof t?t:t.data})).join("+")'; if (t.split(malo).length !== 2) throw new Error('Revisar el arreglo del lector: cambió tesseract.js'); escribir(w, t.replace(malo, '"string"==typeof t?t:t.code})).join("+")'));
    escribir(join(d, 'ocr/eng.json'), JSON.stringify({ datos: leer(join(R, 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')).toString('base64') })); }
}
const w = join(R, 'dist/web');
escribir(join(w, 'manifest.webmanifest'), JSON.stringify({ name: 'Entrenador de hipertrofia', short_name: 'Entrenador', start_url: './', display: 'standalone', background_color: '#1746d1', theme_color: '#1746d1', lang: 'es', icons: [{ src: 'icono.svg', sizes: 'any', type: 'image/svg+xml' }] }));
escribir(join(w, 'icono.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1746d1"/><path d="M14 32h36M20 20v24M44 20v24M12 26v12M52 26v12" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>');
escribir(join(w, 'sw.js'), `const C='entrenador-${Date.now().toString(36)}';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icono.svg'])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('entrenador-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const q=r.clone();caches.open(C).then(c=>c.put(e.request,q))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});`);
console.log('Listo: dist/artefacto y dist/web', (html().length / 1024 | 0) + ' KB', OCR ? 'con lector de fotos' : 'sin lector (ejecuta npm install)');
