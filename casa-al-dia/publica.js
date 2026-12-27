'use strict';
// Arma la versión pública (GitHub Pages) en docs/casa-al-dia. Uso: node casa-al-dia/publica.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const WEB = path.join(__dirname, 'web'), SALE = path.join(__dirname, '../docs/casa-al-dia'), lee = f => fs.readFileSync(path.join(WEB, f), 'utf8');
const guion = f => '<script>\n' + lee(f).replace(/<\/script/gi, '<\\/script') + '</script>';
const cambia = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('No encuentro una sola vez: ' + a); return s.replace(a, () => b); };
(async () => {
  let h = lee('index.html');
  h = cambia(h, 'name="claude:search"', 'name="description"');
  h = cambia(h, '<link rel="stylesheet" href="estilo.css">', `<meta name="theme-color" content="#ffcf3f"><meta name="apple-mobile-web-app-title" content="Casa al día">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icono.png"><link rel="apple-touch-icon" href="icono.png">
<style>
${lee('estilo.css')}</style>`);
  h = cambia(h, '<script src="nucleo.js"></script>', guion('local.js') + '\n' + guion('nucleo.js'));
  h = cambia(h, '<script src="app.js"></script>', guion('app.js'));
  fs.mkdirSync(SALE, { recursive: true }); fs.writeFileSync(path.join(SALE, 'index.html'), h);
  fs.writeFileSync(path.join(SALE, 'manifest.webmanifest'), JSON.stringify({ name: 'Casa al día', short_name: 'Casa al día', lang: 'es', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#ffffff', theme_color: '#ffcf3f', icons: [{ src: 'icono.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 1) + '\n');
  if (!fs.existsSync(path.join(SALE, 'icono.png'))) {
    const n = await chromium.launch(), p = await n.newPage({ viewport: { width: 512, height: 512 } });
    await p.setContent('<body style="margin:0;background:#ffcf3f"><svg width="512" height="512" viewBox="0 0 512 512" fill="none" stroke="#2c1a33" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><path d="M116 246 256 126l140 120v140H116z" fill="#fff"/><path d="M116 316h280M186 316v-44h52v44M290 386v-40h50v40"/></svg>');
    await p.screenshot({ path: path.join(SALE, 'icono.png') }); await n.close();
  }
})();
