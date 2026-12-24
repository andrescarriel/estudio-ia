// Escena 3D: naranja de cubitos en una sala navideña de caricatura realista. Todo se modela por código.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const D = window.DATOS, M = D.m, $ = i => document.getElementById(i);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, out = x => 1 - Math.pow(1 - cl(x), 3);
const io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 };
const back = x => { x = cl(x); return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2) };
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) };
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);

/* ---------- texturas dibujadas ---------- */
function lienzo(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep) } return t;
}
const madera = (a, b, rep) => lienzo(1024, 512, (g, w, h) => {
  for (let p = 0; p < 4; p++) {
    const y0 = p * h / 4; g.fillStyle = C(a).lerp(C(b), .2 + rnd(p, 3) * .35).getStyle(); g.fillRect(0, y0, w, h / 4);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(40,16,6,${.03 + rnd(i, p + 5) * .11})`; g.lineWidth = .6 + rnd(i, p + 9) * 2.2; g.beginPath(); const y = y0 + rnd(i, p + 2) * h / 4; for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .008 + p * 2 + i * .05) * 7); g.stroke() }
    g.fillStyle = 'rgba(20,8,3,.55)'; g.fillRect(0, y0, w, 2.5);
  }
}, rep);
const PAPEL = [['#c8202f', '#fff2e2', 0], ['#1f7a4d', '#ffd36b', 1], ['#f3e6d2', '#c8202f', 2], ['#27428f', '#ffffff', 1]];
const papel = i => lienzo(256, 256, g => {
  const [a, b, t] = PAPEL[i % 4]; g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  if (t == 0) for (let k = -256; k < 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 26, 0); g.lineTo(k + 282, 256); g.lineTo(k + 256, 256); g.fill() }
  if (t == 1) for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 10, 0, 7); g.fill() }
  if (t == 2) for (let k = 0; k < 4; k++) g.fillRect(0, k * 64 + 20, 256, 14);
});
const COD = ['#ff9b4a', '#7ad0ff', '#8cf0a0', '#c9a4ff', '#dfe6f5'];
const codigo = lienzo(512, 1024, (g, w, h) => {
  g.fillStyle = '#0e1526'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { let x = 26 + (i % 5 > 1 ? 40 : 0) + (i % 7 > 4 ? 40 : 0); for (let k = 0; k < 2 + Math.floor(rnd(i, 3) * 3); k++) { const l = 34 + rnd(i, k + 9) * 90; g.fillStyle = COD[Math.floor(rnd(i, k + 20) * 5)]; g.beginPath(); g.roundRect(x, i * 25.6 + 6, l, 13, 6); g.fill(); x += l + 16 } }
}, [1, .42]);
const brillo = lienzo(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) });

/* ---------- dos capas: fondo (desenfocado) y primer plano ---------- */
function motor(id, w, h, claro) {
  const r = new THREE.WebGLRenderer({canvas: $(id), antialias: true, alpha: !claro, preserveDrawingBuffer: true});
  r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92;
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(r); s.environment = p.fromScene(new RoomEnvironment(), .04).texture; return [r, s];
}
const [RF, SF] = motor('cf', 540, 960, true), [RP, SP] = motor('cp', 1080, 1920, false);
SF.environmentIntensity = .28; SP.environmentIntensity = .42; SF.background = C('#120d1e');
const cam = new THREE.PerspectiveCamera(30, 1080 / 1920, .1, 80);
const mat = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, ...o});
const caja = (w, h, d, m, r = .04, s = 3) => { const e = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, s, r), m); e.castShadow = e.receiveShadow = true; return e };
const pon = (p, e, x, y, z) => { e.position.set(x, y, z); p.add(e); return e };
const halo = (p, c, x, y, z, t, o = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: brillo, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o})); s.scale.setScalar(t); return pon(p, s, x, y, z) };
const COL = ['#ff4a38', '#ffc93a', '#46b8ff', '#66f06a', '#ff74d4'];

/* ---------- fondo: sala ---------- */
const suelo = -3.4;
{
  const w = lienzo(512, 512, (g) => { g.fillStyle = '#54639c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5b6ba6' : '#4c5a90'; g.fillRect(i * 64, 0, 64, 512) } g.fillStyle = 'rgba(255,255,255,.10)'; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { g.save(); g.translate(x * 64 + 32, y * 64 + (x % 2) * 32 + 16); g.rotate(.785); g.fillRect(-6, -6, 12, 12); g.restore() } }, [4, 3]);
  const p = pon(SF, new THREE.Mesh(new THREE.PlaneGeometry(26, 20), mat('#ffffff', .92, 0, {map: w})), 0, 5, -9); p.receiveShadow = true;
  const f = pon(SF, new THREE.Mesh(new THREE.PlaneGeometry(26, 14), mat('#ffffff', .5, 0, {map: madera('#8a5a38', '#5a3420', [4, 4])})), 0, suelo, -4); f.rotation.x = -Math.PI / 2; f.receiveShadow = true;
  pon(SF, caja(26, .5, .2, mat('#efe6da', .6)), 0, suelo + .25, -8.9);
}
// ventana con noche nevada
const copos = [];
{
  const v = new THREE.Group(); pon(SF, v, -2.35, 5.0, -8.85);
  const noche = lienzo(256, 340, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#07112e'); r.addColorStop(1, '#3a62a8'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(184, 66, 26, 0, 7); g.fill(); g.fillStyle = '#e9f1ff'; g.beginPath(); g.moveTo(0, 270); g.quadraticCurveTo(70, 225, 140, 262); g.quadraticCurveTo(200, 290, 256, 250); g.lineTo(256, 340); g.lineTo(0, 340); g.fill(); g.fillStyle = '#1d3a4a'; [[40, 262, 44], [92, 256, 60], [222, 262, 50]].forEach(([x, y, s]) => { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .34, y); g.lineTo(x - s * .34, y); g.fill() }) });
  v.add(new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.8), new THREE.MeshBasicMaterial({map: noche})));
  const b = mat('#f6efe4', .45); [[0, 1.95, 3.2, .2], [0, -1.95, 3.2, .2], [-1.5, 0, .2, 4.1], [1.5, 0, .2, 4.1], [0, 0, .11, 3.8], [0, 0, 2.9, .11]].forEach(([x, y, w, h]) => pon(v, caja(w, h, .22, b), x, y, .1));
  pon(v, caja(3.5, .16, .6, b), 0, -2.1, .28); const n = mat('#ffffff', .85); for (let i = 0; i < 9; i++) { const e = pon(v, new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), n), -1.45 + i * .36, -1.98, .3); e.scale.set(1.15, .45, 1) }
  for (let i = 0; i < 60; i++) copos.push(pon(v, new THREE.Mesh(new THREE.CircleGeometry(.025 + rnd(i, 4) * .03, 8), new THREE.MeshBasicMaterial({color: '#fff'})), 0, 0, .03));
}
// árbol: miles de agujas sobre conos en capas
const luces = [];
{
  const a = new THREE.Group(); pon(SF, a, 2.75, suelo, -6.6);
  pon(a, new THREE.Mesh(new THREE.CylinderGeometry(.24, .3, 1.4, 14), mat('#5a3620', .9)), 0, .7, 0).castShadow = true;
  const n = 5200, g = new THREE.ConeGeometry(.055, .52, 4); g.translate(0, .24, 0); const im = new THREE.InstancedMesh(g, mat('#ffffff', .8), n), o = new THREE.Object3D(); im.castShadow = im.receiveShadow = true;
  const capa = k => [1 + k * 1.28, 2.25 - k * .36, 2.35 - k * .16]; // y base, radio, alto
  for (let i = 0; i < n; i++) { const k = Math.floor(Math.pow(rnd(i, 1), 1.25) * 6), [y, r, h] = capa(k), q = Math.pow(rnd(i, 2), 1.5), an = rnd(i, 3) * 6.283, rr = r * (1 - q) * (.86 + .14 * rnd(i, 6)); o.position.set(Math.cos(an) * rr, y + h * q, Math.sin(an) * rr); o.lookAt(Math.cos(an) * 20, y + h * q - 5 - rnd(i, 5) * 9, Math.sin(an) * 20); o.rotateX(Math.PI / 2); o.scale.setScalar(.75 + rnd(i, 7) * .65); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C('#0f5a35').lerp(C('#3f9a4c'), rnd(i, 8) * .75)) }
  a.add(im); for (let k = 0; k < 6; k++) { const [y, r, h] = capa(k); const c = pon(a, new THREE.Mesh(new THREE.ConeGeometry(r * .8, h, 20), mat('#0c4328', .95)), 0, y + h / 2, 0); c.castShadow = true }
  for (let i = 0; i < 34; i++) { const k = i % 6, [y, r, h] = capa(k), q = .06 + rnd(i, 12) * .22, an = .35 + (i * 2.4) % 2.6, rr = r * (1 - q) + .06; pon(a, new THREE.Mesh(new THREE.SphereGeometry(.15 + rnd(i, 3) * .06, 20, 16), mat(['#d3202c', '#f0b52e', '#e8e8f2', '#2f7fd8'][i % 4], .16, .55)), Math.cos(an) * rr, y + h * q, Math.sin(an) * rr).castShadow = true }
  for (let i = 0; i < 46; i++) { const k = Math.floor(i / 8) % 6, [y, r, h] = capa(k), q = .05 + rnd(i, 22) * .55, an = .2 + rnd(i, 23) * 2.8, rr = r * (1 - q) + .1, x = Math.cos(an) * rr, yy = y + h * q, z = Math.sin(an) * rr; const e = pon(a, new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({color: COL[i % 5]})), x, yy, z); luces.push([e, halo(a, COL[i % 5], x, yy, z + .06, .75), i]) }
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .24 : .58, g = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(g) * r, Math.sin(g) * r) }
  const e = pon(a, new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: .12, bevelSize: .05, bevelThickness: .06, bevelSegments: 3}), mat('#ffcf3f', .25, .7, {emissive: '#ffa51e', emissiveIntensity: .7})), 0, 9.85, 0); luces.push([null, halo(a, '#ffcf6a', 0, 9.9, .3, 2.6, .55), -1]);
}
// guirnalda de luces, repisa con medias
{
  const cu = new THREE.CatmullRomCurve3([V(-5, 8.2, -8.4), V(-2.6, 7.35, -8.3), V(0, 8.1, -8.3), V(2.4, 7.4, -8.3), V(5, 8.3, -8.4)]);
  SF.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 60, .03, 6), mat('#173a2a', .8)));
  for (let i = 0; i < 17; i++) { const p = cu.getPoint((i + .5) / 17), c = COL[i % 5]; const e = pon(SF, new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshBasicMaterial({color: c})), p.x, p.y - .16, p.z); e.scale.y = 1.4; luces.push([e, halo(SF, c, p.x, p.y - .16, p.z + .1, 1.15), i + 60]) }
  pon(SF, caja(3.5, .18, .7, mat('#ffffff', .55, 0, {map: madera('#9a6238', '#6b3f22')})), .55, 5.55, -8.6);
  [['#c8202f', -.45], ['#1f7a4d', .55], ['#c8202f', 1.55]].forEach(([c, x], i) => { const g = new THREE.Group(); pon(SF, g, x, 5.0, -8.35); g.rotation.z = (i - 1) * .07; const m = mat(c, .95), b = mat('#fbf6ee', .95); pon(g, caja(.46, .95, .3, m, .14), 0, -.3, 0); const p = pon(g, caja(.75, .4, .32, m, .18), .16, -.82, 0); pon(g, caja(.56, .26, .38, b, .11), 0, .24, 0) });
  [['#f0b52e', -.7, .34], ['#e8e8f2', -.2, .24], ['#d3202c', 1.9, .3]].forEach(([c, x, r]) => pon(SF, new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat(c, .18, .6)), x, 5.64 + r, -8.55).castShadow = true);
}
// escritorio con PC, detrás del personaje
const pantalla = new THREE.MeshBasicMaterial({map: codigo}), leds = [];
{
  const g = new THREE.Group(); pon(SF, g, -.1, .7, -4.4); const t = mat('#ffffff', .5, 0, {map: madera('#b98a5c', '#8a5c36')}), n = mat('#1b1e28', .38, .35), gr = mat('#3a3f50', .45, .3);
  pon(g, caja(6.4, .2, 2.4, t), 0, -.1, 0); [[-3, .9], [3, .9], [-3, -.9], [3, -.9]].forEach(([x, z]) => pon(g, caja(.16, 3.3, .16, n), x, -1.8, z));
  pon(g, caja(2.75, 1.75, .13, n, .06), -1.3, 1.55, -.35); pon(g, new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.52), pantalla), -1.3, 1.58, -.275); pon(g, caja(.22, .8, .12, gr), -1.3, .4, -.42); pon(g, caja(1.0, .07, .6, gr), -1.3, .04, -.35);
  pon(g, caja(1.7, .09, .55, n, .03), -.35, .05, .6); for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) pon(g, caja(.1, .05, .09, gr, .015, 1), -1.08 + c * .122, .11, .42 + r * .12); pon(g, caja(.24, .11, .36, n, .05), .85, .06, .62);
  pon(g, caja(.85, 1.9, 1.7, n, .05), 1.95, .95, -.2); for (let i = 0; i < 2; i++) { const c = ['#ff5a3c', '#46b8ff'][i], a = pon(g, new THREE.Mesh(new THREE.TorusGeometry(.27, .035, 10, 32), new THREE.MeshBasicMaterial({color: c})), 1.95, .55 + i * .75, .67); leds.push([a, halo(g, c, 1.95, .55 + i * .75, .75, 1.3, .55)]) }
  halo(g, '#6fa8ff', -1.3, 1.6, 0, 4.4, .16);
}
// regalos al pie del árbol
function regalo(p, i, x, y, z, w, h, d, ry) { const g = new THREE.Group(); pon(p, g, x, y, z); g.rotation.y = ry; pon(g, caja(w, h, d, mat('#ffffff', .42, 0, {map: papel(i)}), .025), 0, h / 2, 0); const c = mat(['#ffd36b', '#d3202c', '#1f7a4d', '#ffd36b'][i % 4], .28, .35); pon(g, caja(w * .16, h + .02, d + .02, c, .01), 0, h / 2, 0); pon(g, caja(w + .02, h + .02, d * .16, c, .01), 0, h / 2, 0); [-1, 1].forEach(s => { const m = pon(g, new THREE.Mesh(new THREE.TorusGeometry(w * .17, w * .05, 10, 22), c), s * w * .16, h + w * .11, 0); m.scale.y = .72; m.rotation.z = s * .5; m.castShadow = true }); pon(g, caja(w * .13, w * .13, w * .13, c, .02), 0, h + w * .05, 0); return g }
regalo(SF, 0, 1.35, suelo, -4.4, 1.3, 1.1, 1.2, .3); regalo(SF, 1, 2.75, suelo, -4.0, 1.1, 1.6, 1.1, -.25); regalo(SF, 2, 3.8, suelo, -4.6, 1.2, .9, 1.2, .5);
// sombra con cuernos en la pared
const sombra = pon(SF, new THREE.Mesh(new THREE.PlaneGeometry(9.5, 12), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false, depthTest: false, map: lienzo(512, 640, g => { g.filter = 'blur(7px)'; g.fillStyle = '#020204'; g.beginPath(); g.ellipse(256, 440, 172, 170, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(130, 340); g.quadraticCurveTo(210, 230, 262, 60); g.quadraticCurveTo(300, 230, 384, 340); g.fill(); [[1, 0], [-1, 512]].forEach(([s, o]) => { g.beginPath(); g.moveTo(o + s * 120, 360); g.quadraticCurveTo(o + s * 10, 250, o + s * 62, 120); g.quadraticCurveTo(o + s * 84, 240, o + s * 190, 290); g.fill(); g.lineWidth = 34; g.lineCap = 'round'; g.strokeStyle = '#020204'; g.beginPath(); g.moveTo(o + s * 110, 460); g.quadraticCurveTo(o + s * 20, 470, o + s * 34, 350); g.stroke() }) })})), 0, 4.1, -8); sombra.renderOrder = 5;
const LF = {h: new THREE.HemisphereLight('#ffe2bd', '#3a2a4a', .75), k: new THREE.SpotLight('#ffd9a0', 190, 0, .9, .7), a: new THREE.PointLight('#ffb35a', 26, 12), v: new THREE.PointLight('#7fb0ff', 24, 9), r: new THREE.PointLight('#ffffff', 0, 30)};
LF.k.position.set(3.5, 9.5, 3); LF.k.target.position.set(0, 1, -7); LF.k.castShadow = true; LF.k.shadow.mapSize.set(1024, 1024); LF.k.shadow.bias = -.0008; LF.a.position.set(2.2, 3.2, -3.6); LF.v.position.set(-2.3, 4.6, -6.6); LF.r.position.set(0, -2.5, 2); Object.values(LF).forEach(l => SF.add(l)); SF.add(LF.k.target);
RF.shadowMap.autoUpdate = false; RF.shadowMap.needsUpdate = true;

/* ---------- primer plano: mesa ---------- */
const mesa = new THREE.Group(); SP.add(mesa);
{
  const t = madera('#a8683c', '#7c4524', [1.2, 1.1]), e = pon(mesa, caja(11, .4, 5.4, mat('#ffffff', .36, 0, {map: t, bumpMap: t, bumpScale: 1.2}), .06), 0, -.2, 1.25);
  regalo(mesa, 0, 1.72, 0, -.72, .62, .52, .6, .45); regalo(mesa, 2, 1.62, 0, .55, .4, .3, .4, -.35);
  const tz = new THREE.Group(); pon(mesa, tz, -1.62, 0, -.15); const pr = [[0, 0], [.27, 0], [.31, .05], [.33, .62], [.31, .66], [.28, .62], [.27, .1], [0, .08]].map(p => new THREE.Vector2(...p)); const cu = new THREE.Mesh(new THREE.LatheGeometry(pr, 40), mat('#c8202f', .22, 0, {side: THREE.DoubleSide})); cu.castShadow = cu.receiveShadow = true; tz.add(cu);
  const as = pon(tz, new THREE.Mesh(new THREE.TorusGeometry(.17, .045, 12, 26, Math.PI * 1.1), mat('#c8202f', .22)), -.33, .35, 0); as.rotation.z = Math.PI * .45; as.castShadow = true; const ch = pon(tz, new THREE.Mesh(new THREE.CircleGeometry(.28, 30), mat('#4a2413', .3)), 0, .56, 0); ch.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 5; i++) { const m = pon(tz, caja(.11, .1, .11, mat('#fff8f0', .8), .035), Math.cos(i * 1.3) * .14, .59, Math.sin(i * 1.3) * .13); m.rotation.y = i }
  const cn = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .75, 0), V(.03, .95, 0), V(.16, 1.03, 0), V(.29, .95, 0), V(.31, .82, 0)]), ct = lienzo(256, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#d3202c'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 15, 0); g.lineTo(i * 32 + 31, 64); g.lineTo(i * 32 + 16, 64); g.fill() } }); const b = pon(tz, new THREE.Mesh(new THREE.TubeGeometry(cn, 40, .042, 12), mat('#ffffff', .25, 0, {map: ct})), .1, .12, .1); b.rotation.z = -.2; b.castShadow = true;
}
/* ---------- la naranja: cubitos ---------- */
const yo = new THREE.Group(), cu = new THREE.Group(); SP.add(yo); yo.add(cu); const CY = 1.28, RX = 1.09, tam = .088, o3 = new THREE.Object3D();
const cubo = (s, r = .16) => new RoundedBoxGeometry(s, s, s, 1, s * r);
function cubos(lista, m) { const im = new THREE.InstancedMesh(cubo(tam * .985), m, lista.length); lista.forEach(([x, y, z, c], i) => { o3.position.set(x, y, z); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); im.setColorAt(i, c) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; cu.add(im); return im }
{
  const L = [], B = [], n = 14, d = (x, y, z) => Math.sqrt((x / RX) ** 2 + y * y + (z / 1.02) ** 2);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
    const x = i * tam, y = j * tam, z = k * tam, q = d(x, y, z), s = i * 911 + j * 57 + k * 7919;
    if (q <= 1.0 && y < .74 && (d(x + tam, y, z) > 1 || d(x - tam, y, z) > 1 || d(x, y + tam, z) > 1 || d(x, y - tam, z) > 1 || d(x, y, z + tam) > 1 || d(x, y, z - tam) > 1)) { const c = C('#ff7a08').lerp(C('#f05402'), .15 + rnd(s, 2) * .5); if (rnd(s, 5) > .93) c.lerp(C('#b84a06'), .55); if (rnd(s, 6) > .95) c.lerp(C('#ffc56a'), .5); c.lerp(C('#c94c08'), cl(-y - .35) * .5); L.push([x, y, z, c]) }
    const rr = Math.sqrt((x / RX) ** 2 + (z / 1.02) ** 2), br = Math.sqrt(1 - y * y); if (y < -.66 && y > -.84 && rr > Math.sqrt(Math.max(0, 1 - y * y)) - .03 && rr < br + .19) B.push([x, y, z, C((Math.floor((Math.atan2(z, x) + 3.2) * 3.4) % 3) == 0 ? '#f4efe2' : '#1f8a50').multiplyScalar(.9 + rnd(s, 3) * .2)]);
  }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) B.push([.42 + i * tam + j * .012, -.8 - j * tam * .9, .76 + k * tam - j * .004, C(j == 3 ? '#f4efe2' : '#1f8a50').multiplyScalar(.9 + rnd(i * 7 + j, 3) * .2)]);
  cubos(L, mat('#ffffff', .46)); cubos(B, mat('#ffffff', .9));
}
const zs = (x, y) => 1.02 * Math.sqrt(Math.max(.02, 1 - (x / RX) ** 2 - y * y));
// ojos, párpados y cejas
const ojos = [-1, 1].map(s => {
  const g = new THREE.Group(), x = s * .355, y = .1; pon(cu, g, x, y, zs(x, y) - .015); g.rotation.set(-.08, s * .3, 0);
  const bl = caja(.42, .5, .12, mat('#ffffff', .12), .058, 4), pu = new THREE.Group(); g.add(bl); pu.add(caja(.21, .25, .05, mat('#1c0d08', .08), .024, 3)); pon(pu, caja(.075, .085, .02, new THREE.MeshBasicMaterial({color: '#fff'}), .009, 2), -.045, .06, .026); pon(g, pu, 0, 0, .06);
  const pm = mat('#f26a08', .5), ps = caja(.46, 1, .17, pm, .02, 2), pi = caja(.46, 1, .165, pm, .02, 2); g.add(ps, pi); const ce = new THREE.Group(); [0, 1, 2, 3].forEach(i => pon(ce, caja(.105, .085, .1, mat('#5a2208', .8), .018, 2), (i - 1.5) * .108, -Math.abs(i - 1.5) * .012, 0)); pon(g, ce, 0, .34, .1); const li = pon(g, caja(.36, .045, .04, mat('#4a1c08', .7), .015, 2), 0, -.17, .11); return {s, g, pu, ps, pi, ce, li};
});
const cachete = [-1, 1].map(s => { const m = new THREE.MeshBasicMaterial({map: brillo, color: '#ff3a1c', transparent: true, opacity: .45, depthWrite: false}), e = pon(cu, new THREE.Mesh(new THREE.PlaneGeometry(.42, .3), m), s * .68, -.2, zs(.68, -.2) + .1); e.rotation.set(.15, s * .62, 0); return m });
// boca de cubitos: se decide celda por celda según la voz
const tb = .052, NB = 25 * 13, boca = new THREE.InstancedMesh(cubo(tb), mat('#ffffff', .5), NB); boca.frustumCulled = false; boca.setColorAt(0, C('#fff')); cu.add(boca); const cNeg = C('#2c0604'), cDie = C('#fffaf0'), cLen = C('#ff5548'), cLab = C('#4a1204');
// gorro de fieltro: cubre toda la cabeza, hoja incluida
const ANI = 30, SEG = 44, gg = new THREE.CylinderGeometry(1, 1, 1, SEG, ANI, true), fieltro = lienzo(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = Math.floor(90 + rnd(i, 3) * 90); g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 2, 2) } }, [6, 4]); fieltro.colorSpace = THREE.NoColorSpace;
const gorro = new THREE.Mesh(gg, new THREE.MeshPhysicalMaterial({color: '#c20a14', roughness: .82, bumpMap: fieltro, bumpScale: 1.6, sheen: .25, sheenColor: C('#ff5a50'), sheenRoughness: .6, side: THREE.DoubleSide})), gc = new THREE.Group(); gorro.castShadow = gorro.receiveShadow = true; gorro.frustumCulled = false; cu.add(gc); gc.add(gorro); gc.rotation.x = -.1;
const lana = mat('#ffffff', .95), YB = .6;
{ const n = 520, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075, 1), lana, n); for (let i = 0; i < n; i++) { const a = rnd(i, 1) * 6.283, b = rnd(i, 2) * 6.283, r = .135 * (.8 + .3 * rnd(i, 3)); o3.position.set(Math.cos(a) * (.93 + Math.cos(b) * r), YB + Math.sin(b) * r * 1.1, Math.sin(a) * (.88 + Math.cos(b) * r)); o3.rotation.set(rnd(i, 4) * 6, rnd(i, 5) * 6, 0); o3.scale.setScalar(.7 + rnd(i, 6) * .6); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix) } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; gc.add(im); const t = new THREE.Mesh(new THREE.TorusGeometry(.92, .12, 14, 50), lana); t.rotation.x = Math.PI / 2; t.position.y = YB; gc.add(t) }
const pom = new THREE.Group(); { const n = 150, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 1), lana, n); for (let i = 0; i < n; i++) { const u = rnd(i, 1) * 2 - 1, a = rnd(i, 2) * 6.283, r = .2 * (.85 + rnd(i, 3) * .25), q = Math.sqrt(1 - u * u); o3.position.set(q * Math.cos(a) * r, u * r, q * Math.sin(a) * r); o3.scale.setScalar(.7 + rnd(i, 6) * .6); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix) } im.castShadow = true; im.frustumCulled = false; pom.add(im, new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), lana)); gc.add(pom) }
// brazos y piernas de cubitos
const NA = 9, brazos = [-1, 1].map(s => { const im = new THREE.InstancedMesh(cubo(.15), mat('#ef5c04', .48), NA), ma = new THREE.Group(); [[0, 0, 0, .23], [s * -.1, .1, .02, .1], [.0, .13, .02, .1], [s * .1, .1, .02, .1]].forEach(([x, y, z, q]) => pon(ma, caja(q, q, q, mat('#ff8112', .46), q * .16, 2), x, y, z)); im.castShadow = true; im.frustumCulled = false; cu.add(im, ma); return {s, im, ma} });
const piernas = new THREE.Group(); yo.add(piernas); [-1, 1].forEach(s => { pon(piernas, caja(.17, .3, .17, mat('#d9600c', .5), .03), s * .36, .24, .05); pon(piernas, caja(.3, .17, .42, mat('#3a1a0e', .35), .05), s * .37, .085, .14); pon(piernas, caja(.32, .08, .3, mat('#f8f2e6', .9), .03), s * .37, .19, .07) });
const gota = pon(cu, new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), new THREE.MeshPhysicalMaterial({color: '#9fdcff', roughness: .05, transmission: 0, transparent: true, opacity: .9})), 0, 0, 0); gota.scale.set(.8, 1.35, .8);
// ventanas «hecho por mí»
const TX = ['tu trabajo', 'tu código', 'tus tests', 'tu informe', 'tu correo', 'tu deploy', 'tu tarea', 'tu agenda', 'todo'];
const PV = [[0, 3.75, -1.6], [-1.42, 2.75, -1.1], [1.42, 2.62, -1.2], [-1.62, 1.62, -.9], [1.62, 1.5, -.8], [-1.05, 4.35, -2], [1.1, 4.3, -2], [-1.5, .62, .9], [1.5, .55, .9]];
const vent = TX.map((s, i) => { const dib = g => { g.fillStyle = '#0c0c12'; g.strokeStyle = '#9a9aa6'; g.lineWidth = 5; g.beginPath(); g.roundRect(4, 4, 504, 280, 24); g.fill(); g.stroke(); g.fillStyle = '#4a4a58'; g.beginPath(); g.roundRect(6, 6, 500, 50, [22, 22, 0, 0]); g.fill(); ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(36 + k * 34, 31, 10, 0, 7); g.fill() }); g.font = '600 56px "IBM Plex Mono"'; g.fillStyle = '#fff'; g.fillText('> ' + s, 34, 146); g.font = '600 44px "IBM Plex Mono"'; g.fillStyle = '#ff6a50'; g.fillText('hecho por mí', 34, 224) }; const m = new THREE.MeshBasicMaterial({transparent: true, side: THREE.DoubleSide, toneMapped: false, map: lienzo(512, 288, dib)}), e = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .73), m); e.visible = false; e.redibuja = () => { dib(m.map.image.getContext('2d')); m.map.needsUpdate = true }; SP.add(e); return e });
const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(.085, .055, .012), mat('#ffffff', .5), 150); for (let i = 0; i < 150; i++) conf.setColorAt(i, C(COL[i % 5])); conf.frustumCulled = false; SP.add(conf);
const L = {h: new THREE.HemisphereLight('#ffe9cf', '#5a3a30', .75), k: new THREE.DirectionalLight('#ffe9c8', 2.3), a: new THREE.PointLight('#ff9a4a', 22, 9), v: new THREE.PointLight('#6fa6ff', 26, 9), b: new THREE.PointLight('#ffffff', 0, 9), g: new THREE.PointLight('#ffffff', 0, 9)}; L.g.position.set(-2.6, 4.2, 2.4);
L.k.position.set(3, 5.6, 5); L.k.castShadow = true; L.k.shadow.mapSize.set(2048, 2048); Object.assign(L.k.shadow.camera, {left: -3.4, right: 3.4, top: 4.4, bottom: -2.4, near: 1, far: 16}); L.k.shadow.bias = -.0006; L.k.shadow.normalBias = .02; L.k.shadow.radius = 5; L.a.position.set(3, 2.6, -2.2); L.v.position.set(-3, 3.2, -2); L.b.position.set(0, .7, 3.6); Object.values(L).forEach(l => SP.add(l));

/* ---------- animación ---------- */
const pista = (P, t, dur = .28) => { let v = P[0][1]; for (let i = 1; i < P.length; i++) { const k = io((t - P[i][0]) / (P[i][2] || dur)); if (k <= 0) break; v = Array.isArray(v) ? v.map((x, j) => mix(x, P[i][1][j], k)) : mix(v, P[i][1], k) } return v };
const muestra = (a, t) => { const f = t * D.fps, i = Math.floor(f); return mix(a[i] || 0, a[i + 1] || 0, f - i) };
const parpadeo = t => { let m = 0; D.parpadeos.forEach(b => { const x = Math.abs(t - b); if (x < .09) m = Math.max(m, 1 - x / .09) }); return m };
const salto = (t, t0, h, d) => { const x = (t - t0) / d; return x > 0 && x < 1 ? h * 4 * x * (1 - x) : 0 };
const REP = [1.12, -.12, .15, 1.38, -.52, .25, 1.12, -.78, .35];
const espejo = b => b.map((v, i) => i % 3 ? v : v);
function brazo(B, b) { // hombro, codo y mano; x hacia afuera
  const p = (i) => V(B.s * b[i * 3], b[i * 3 + 1], b[i * 3 + 2]), a = p(0), c = p(1), e = p(2), q = new THREE.QuadraticBezierCurve3(a, c, e);
  for (let i = 0; i < NA; i++) { const u = i / (NA - .4), x = q.getPoint(u), g = q.getTangent(u); o3.position.copy(x); o3.up.set(0, 0, 1); o3.lookAt(x.clone().add(g)); const s = 1 - .15 * u; o3.scale.set(s, s, s); o3.updateMatrix(); B.im.setMatrixAt(i, o3.matrix) } o3.up.set(0, 1, 0); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); B.im.instanceMatrix.needsUpdate = true; B.ma.position.copy(e); const g = q.getTangent(1); B.ma.rotation.set(0, 0, Math.atan2(-g.x, g.y) * .8);
}
function gorroForma(t, tx, ty, tz, mal) {
  const A = V(0, YB - .06, 0), B = V(0, 1.55, -.05), Cc = V(mix(.35, .04, mal), mix(2.05, 2.3, mal), 0), E = V(tx, ty, tz), cv = new THREE.CubicBezierCurve3(A, B, Cc, E), p = gg.attributes.position;
  for (let r = 0; r <= ANI; r++) { const u = r / ANI, c = cv.getPoint(u), g = cv.getTangent(u), e1 = V(1, 0, 0).addScaledVector(g, -g.x).normalize(), e2 = V().crossVectors(e1, g).normalize(), R = Math.pow(1 - u, .7) * .86 * (1 + .07 * Math.sin(Math.PI * u)) + .035;
    for (let s = 0; s <= SEG; s++) { const a = s / SEG * 6.28318, w = R * (1 + .028 * Math.sin(a * 5 + u * 9) * Math.sin(Math.PI * u) + .02 * Math.sin(u * 26 + a)); const i = r * (SEG + 1) + s; p.setXYZ(i, c.x + (e1.x * Math.cos(a) * RX + e2.x * Math.sin(a)) * w, c.y + (e1.y * Math.cos(a) + e2.y * Math.sin(a)) * w, c.z + (e1.z * Math.cos(a) * RX + e2.z * Math.sin(a)) * w) } }
  p.needsUpdate = true; gg.computeVertexNormals(); pom.position.copy(E);
}
let ok = false; const subs = D.subs.map(p => { const e = document.createElement('div'); e.className = 'sub'; p.pal.forEach(w => { const s = document.createElement('span'); s.textContent = w.p; if (w.c) s.className = w.c; e.appendChild(s); w.el = s }); $('subs').appendChild(e); p.el = e; return p });
const nieve = [...Array(60)].map(() => { const e = document.createElement('i'); $('fin').appendChild(e); return e });

window.render = async t => {
  if (!ok) {
    await document.fonts.load('600 56px "IBM Plex Mono"'); vent.forEach(e => e.redibuja()); subs.forEach(p => { p.el.style.display = 'block'; const x = p.pal.map(w => w.el.getBoundingClientRect()), a = Math.min(...x.map(r => r.left)), b = Math.max(...x.map(r => r.right)); p.k = Math.min(1, 950 / (b - a)) }); ok = true }
  const gris = cl(io((t - M.gris0) / (M.gris1 - M.gris0)) - out((t - M.color) / .22)), mal = cl(io((t - M.mal) / 1.2) - out((t - M.color) / .18)), risa = cl((t - M.risa) / .15) * (t < M.risa1 ? 1 : 0), ultimo = t >= M.asoma, a = muestra(D.amp, t), v = muestra(D.vis, t);
  /* cámara */
  const dist = pista([[0, 11.8], [.01, 13.4, 1.1], [M.v2, 12.6, 1.6], [M.v3, 11.4, 2.2], [M.mal, 10.4, 2.4], [M.risa, 8.9, .35], [M.color, 13.4, .18], [M.jeje, 10.8, .5], [M.v7, 13.4, .4], [M.v8, 12.8, .5]], t), alt = pista([[0, 2.0], [M.mal, .5, 1.8], [M.color, 2.0, .16]], t), mira = pista([[0, 1.32], [M.mal, 1.62, 1.8], [M.color, 1.32, .16], [M.jeje, 1.45, .5], [M.v7, 1.32]], t);
  const tem = risa * (.018 + .03 * a) + (t > M.golpe && t < M.color ? .07 * Math.exp(-(t - M.golpe) * 7) : 0), lat = pista([[0, .5], [.01, 0, 1.6], [M.v2, -.5, 3], [M.v3, .45, 3], [M.mal, 0, 1.5], [M.color, 0, .1], [M.jeje, .25, .6], [M.v7, 0]], t);
  if (ultimo) { cam.position.set(0, 1.9, 12.4); cam.lookAt(0, 1.32, 0) } else { cam.position.set(lat + Math.sin(t * 71) * tem, alt + Math.cos(t * 83) * tem, dist); cam.up.set(Math.sin(pista([[0, 0], [M.mal, .075, 2], [M.risa, -.07, .4], [M.color, 0, .2]], t)), 1, 0); cam.lookAt(Math.sin(t * 67) * tem, mira, 0) } if (ultimo) cam.up.set(0, 1, 0); cam.updateMatrixWorld();
  $('mundo').style.filter = gris > .002 ? `grayscale(${gris}) contrast(${1 + .22 * gris})` : 'none'; $('vin').style.opacity = .3 + .5 * mal;
  /* luces */
  const fl = mal > .05 ? (Math.sin(t * 37) + Math.sin(t * 23.3) > .2 ? 1 : .35) : 1; L.k.intensity = 2.3 * (1 - .9 * mal); L.h.intensity = .75 * (1 - .75 * mal); L.a.intensity = 22 * (1 - .6 * mal); L.v.intensity = 26 * (1 + .5 * mal); L.g.intensity = 60 * (t < M.color ? mal : 0); L.b.intensity = 20 * (t < M.color ? mal : 0) * (.75 + .25 * fl); LF.h.intensity = .75 * (1 - .8 * mal); LF.k.intensity = 190 * (1 - .93 * mal); LF.a.intensity = 26 * (1 - .8 * mal); LF.r.intensity = 170 * mal * (.8 + .2 * fl); SP.environmentIntensity = .42 * (1 - .75 * mal); SF.environmentIntensity = .28 * (1 - .7 * mal);
  luces.forEach(([e, h, i]) => { const on = i < 0 ? 1 : mal > .6 ? (fl > .5 ? .35 : .05) : Math.sin(t * 4.5 + i * 2.1) > -.1 ? 1 : .22; h.material.opacity = .75 * on; if (e) e.material.color.set(COL[((i % 5) + 5) % 5]).multiplyScalar(.35 + .9 * on) }); sombra.material.opacity = .9 * mal; sombra.scale.setScalar(.92 + .1 * mal + .02 * risa * Math.sin(t * 22));
  const pt = t < M.mal || t >= M.color ? t : M.mal + (t - M.mal) * .25; copos.forEach((c, i) => c.position.set(-1.4 + rnd(i) * 2.8 + Math.sin(pt + i) * .08, 1.85 - ((rnd(i, 2) * 3.7 + pt * (.35 + rnd(i, 3) * .4)) % 3.7), .03)); codigo.offset.y = -(t < M.mal ? t * .06 : M.mal * .06 + (t - M.mal) * .3) % 1; leds.forEach(([r, h], i) => { h.material.opacity = .4 + .2 * Math.sin(t * 3 + i * 2) });
  /* cuerpo */
  const susp = t > M.color + .35 && t < M.jeje ? Math.sin(Math.PI * cl((t - M.color - .35) / (M.jeje - M.color - .35))) : 0, caeF = t > M.fuera ? io((t - M.fuera) / .42) : 0, sal = Math.sin(t * 11) * .16, hab = a > .12 ? 1 : 0;
  let x = 0, y = salto(t, M.color, .3, .3) + salto(t, M.v7 + .1, .36, .4) + salto(t, M.v8 + .05, .5, .45) + salto(t, M.v8 + .55, .3, .35) + Math.abs(Math.sin(t * 16)) * .08 * risa - (1 - back((t + .12) / .42)) * .9, e = pista([[0, 1], [M.mal, 1.04, 1.6], [M.risa, 1.08, .2], [M.color, 1, .14]], t);
  let ry = pista([[0, .1], [M.v2, -.28, .5], [M.v2b, .16, .4], [M.v3, -.2, .6], [M.mal, 0, .8], [M.color, 0, .1], [M.color + .45, -.3, .3], [M.jeje, -.62, .3], [M.v7, .05, .3]], t) + Math.sin(t * 1.3) * .04, rx = pista([[0, 0], [M.v2, .05], [M.v2b, 0], [M.mal, .1, .9], [M.risa, -.2, .2], [M.color, 0, .12]], t) + risa * Math.sin(t * 16) * .06, rz = Math.sin(t * 1.7) * .022 + hab * Math.sin(t * 9) * .02 * a + pista([[0, 0], [M.v2, .07], [M.v2b, -.05], [M.v3, .03], [M.mal, 0], [M.jeje, -.08, .3], [M.v7, 0]], t) + risa * Math.sin(t * 16) * .05;
  mesa.visible = !ultimo; if (ultimo) { const k = back((t - M.asoma) / .35); x = mix(3.6, 1.12, k); if (t > M.sale) x = mix(1.12, 4, io((t - M.sale) / .3)); y = -.75; rz = mix(-.1, .36, k) + Math.sin(t * 2) * .02; ry = -.34; rx = 0; e = 1 } else y -= caeF * 5.2;
  const alto = 1 + Math.sin(t * 2.1) * .008 + susp * .05 - (t > M.color && t < M.color + .3 ? .1 * Math.sin((t - M.color) * 21) : 0) + salto(t, M.v8, .06, .3) + hab * a * .018, an = 1 / Math.sqrt(alto);
  yo.position.set(x, y, .3); yo.scale.setScalar(e); if (ultimo) yo.rotation.z = rz; else yo.rotation.z = 0; cu.position.y = CY - (1 - alto) * -.9 * 0; cu.scale.set(an, alto, an); cu.rotation.set(rx, ry, ultimo ? 0 : rz); piernas.rotation.y = ry * .5;
  /* brazos: hombro, codo, mano (x hacia afuera) */
  const UP = [1.05, -.05, .1, 1.62, .1, .3, 1.55, .72, .35], BI = pista([[0, [1.05, -.05, .1, 1.62, 0, .3, 1.5, .55, .35]], [M.v2, [1.05, -.15, .2, 1.35, -.7, .6, .72, -.62, 1.02]], [M.v2b, [1.05, -.12, .2, 1.4, -.45, .5, 1.25, -.7, .7]], [M.v3, REP], [M.mal, [1.0, -.2, .35, 1.25, -.95, .95, .17, -.72, 1.34], .6], [M.risa, [1.05, -.05, .1, 1.7, .05, .4, 1.62, .78, .5], .2], [M.color, REP, .14], [M.jeje, REP], [M.v7, UP], [M.v7 + 1.5, REP], [M.v8, UP]], t), BD = pista([[0, UP], [M.v2, [1.05, -.15, .2, 1.35, -.7, .6, .72, -.62, 1.02]], [M.v2b, [1.05, -.1, .2, 1.45, -.1, .6, 1.5, .28, .8]], [M.v3, REP], [M.mal, [1.0, -.2, .35, 1.25, -.95, .95, .17, -.86, 1.3], .6], [M.risa, [1.05, -.05, .1, 1.7, .05, .4, 1.62, .78, .5], .2], [M.color, REP, .14], [M.jeje, [1.05, -.05, .1, 1.62, .15, .1, 1.18, .72, .28]], [M.v7, UP], [M.v7 + 1.5, REP], [M.v8, UP]], t);
  if (ultimo) { BI.splice(0, 9, 1.05, -.1, .2, 1.4, -.1, .8, .62, -.22, 1.2); BD.splice(0, 9, ...REP) }
  if (t < M.v2 || (t > M.v8 && t < M.fuera)) BD[6] += sal; if (t > M.v8 && t < M.fuera) BI[6] += sal; const fr = mal * (1 - risa) * Math.sin(t * 9) * .09; BI[7] += fr; BD[7] -= fr; BI[6] += Math.abs(fr) * .5; if (risa) { BI[7] += Math.sin(t * 33) * .05; BD[7] += Math.cos(t * 31) * .05 }
  brazo(brazos[0], BI); brazo(brazos[1], BD);
  /* ojos */
  const mir = pista([[0, [0, 0]], [M.v2, [.06, .05]], [M.v2 + 1.1, [0, 0]], [M.v3, [.05, 0]], [M.mal, [0, .02]], [M.risa, [0, .05]], [M.color, [0, 0], .1], [M.color + .45, [-.05, -.04], .2], [M.jeje, [.1, -.01], .22], [M.v7 - .05, [0, 0], .2], [M.asoma, [.06, 0], .01]], t), ab = pista([[0, 1], [M.v2, .6], [M.v2b, 1], [M.v3, .72], [M.mal, .6, .8], [M.risa, .66, .15], [M.color, 1.1, .1], [M.color + .4, .3, .3], [M.jeje, .78, .2], [M.v7, 1]], t) * (1 - parpadeo(t)), cej = pista([[0, .37], [M.v2, .3], [M.v2b, .37], [M.v3, .33], [M.mal, .24, .8], [M.color, .4, .1], [M.color + .45, .33], [M.jeje, .36], [M.v7, .38]], t);
  ojos.forEach(o => { const c = Math.min(1, ab); o.pu.visible = c > .28; o.li.visible = c <= .28; const h = Math.max(.03, (1 - c) * .46 + .05), hi = c < .35 ? .1 : .03; o.pu.position.set(mir[0], mir[1] * .9 - (1 - c) * .06, .06); o.pu.scale.setScalar(mix(1, .56, mal) * (t > M.color && t < M.color + .4 ? .65 : 1)); o.ps.scale.y = h; o.ps.position.set(0, .275 - h / 2, .01); o.ps.rotation.z = o.s * .2 * mal; o.pi.scale.y = hi; o.pi.position.set(0, -.262 + hi / 2, .008); o.ce.position.y = cej + (t > M.jeje && t < M.v7 && o.s > 0 ? .05 : 0); o.ce.position.z = .13; o.ce.rotation.z = o.s * (mix(-.08, .5, mal) + (t > M.v2 && t < M.v2b ? .16 : 0) - (t > M.color && t < M.v7 ? .22 : 0)) }); cachete.forEach(m => m.opacity = .42 * (1 - mal));
  /* boca */
  const fe = pista([[0, 1], [M.v2, -.3], [M.v2b, .8], [M.v3, .1], [M.mal, .75, .8], [M.risa, 1.2, .12], [M.color, -.15, .1], [M.jeje, 1, .2], [M.v7, 1]], t); let ap = a * .27 + risa * .2 * (.45 + .55 * a), w = (mix(.27, .36, cl(fe)) * (1 + .16 * v) + risa * .12); if (susp > .1) { ap = Math.max(ap, .1 * susp); w = mix(w, .11, susp) }
  let n = 0; const y0 = -.3, cs = Math.round((ap) / tb);
  for (let i = 0; i < 25; i++) for (let j = 0; j < 13; j++) { const X = (i - 12) * tb, q = X / w; let c = null; if (Math.abs(q) <= 1) { const top = Math.round((fe * .11 * (q * q - .35)) / tb), prof = Math.round(cs * Math.sqrt(1 - q * q * .92)), f = top + 0 - (j - 2) * -1; const r = top - (2 - j) * -1, k = j - 2 + top; /* fila bajo el labio */ const fila = j - (2 - top); if (fila >= 0 && fila <= prof) { c = prof < 1 ? cLab : fila == prof ? cLab : cNeg; if (prof >= 2 && fila == 0) c = Math.abs(q) < .86 ? cDie : cLab; if (prof >= 4 && fila == 1 && Math.abs(q) < .78) c = cDie; if (mal > .4 && prof >= 3 && Math.abs(Math.abs(q) - .62) < .1 && fila <= 2) c = cDie; if (prof >= 4 && fila >= prof - 2 && fila < prof && Math.abs(q) < .5) c = cLen } }
    if (c) { const Y = y0 - (j - 2) * tb; o3.position.set(X, Y, zs(X, Y) + .1 - (c === cNeg ? .012 : 0)); o3.updateMatrix(); boca.setMatrixAt(n, o3.matrix); boca.setColorAt(n, c); n++ } } boca.count = n; boca.instanceMatrix.needsUpdate = true; boca.instanceColor.needsUpdate = true;
  const gk = cl((t - M.color - .5) / .2) * (1 - cl((t - M.v7) / .2)); gota.visible = gk > .01; gota.material.opacity = .9 * gk; { const Y = .28 - cl((t - M.color - .5) / 1.6) * .3; gota.position.set(.8, Y, zs(.8, Y) + .1) }
  /* gorro */
  const tx = mix(1.18, .12, mal) + Math.sin(t * 2.6) * .04 + risa * Math.sin(t * 16 - 1) * .18 + (t > M.color ? .3 * Math.exp(-(t - M.color) * 5) * Math.sin((t - M.color) * 24) : 0) + rz * 1.2 + ry * -.2, ty = mix(1.12, 2.85, mal) + Math.cos(t * 2.6) * .03 + salto(t, M.v8 + .12, .45, .45) + salto(t, M.v7 + .16, .4, .45) + salto(t, M.color + .05, .5, .4); gorroForma(t, tx, ty, mix(.35, 0, mal), mal); gc.position.y = salto(t, M.color, .14, .34) + salto(t, M.v8 + .05, .1, .5);
  /* ventanas y confeti */
  vent.forEach((m, i) => { const q = t - M.trabajo - i * .16, f = t >= M.color ? out((t - M.color) / .22) : 0; m.visible = q > 0 && f < 1; if (!m.visible) return; const p = PV[i], s = .5 + .5 * back(q / .22); m.position.set(p[0] * (1 + f * .8), p[1] + Math.sin(t * 1.4 + i) * .035 - f * 1.5, p[2]); m.rotation.set(0, -p[0] * .17, (rnd(i, 8) - .5) * .2 + f * 1.5 * (i % 2 ? 1 : -1)); m.scale.setScalar(s * (1 - f * .4)); m.material.opacity = 1 - f });
  for (let i = 0; i < 150; i++) { const q = t - (i < 65 ? M.v7 + .35 : M.v8 + .1), S = i % 2 ? 1 : -1; if (q < 0 || q > 3.8 || t > M.negro + .4) { o3.scale.setScalar(0); o3.position.set(0, -9, 0) } else { const vx = -S * (1 + rnd(i, 6) * 2.6), vy = 5.5 + rnd(i, 7) * 4; o3.scale.setScalar(1); o3.position.set(S * 2 + vx * (1 - Math.exp(-q * 1.5)) / 1.5, .6 + vy * (1 - Math.exp(-q * 1.9)) / 1.9 - .75 * q * q, .3 + (rnd(i, 9) - .3) * 2.6); o3.rotation.set(q * 7 * rnd(i, 10) + i, q * 6 * rnd(i, 11), q * 5) } o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix) } o3.scale.setScalar(1); o3.rotation.set(0, 0, 0); conf.instanceMatrix.needsUpdate = true;
  /* cierre y último chiste */
  const ne = t >= M.negro ? io((t - M.negro) / .35) : 0; $('fin').style.opacity = ne; $('cp').style.opacity = ultimo ? 1 : 1 - ne; nieve.forEach((c, i) => { const r = 3 + rnd(i, 14) * 7; c.style.cssText = `position:absolute;border-radius:50%;background:#fff;opacity:.75;width:${2 * r}px;height:${2 * r}px;left:${rnd(i, 11) * 1080 + Math.sin(t + i) * 22}px;top:${(rnd(i, 12) * 1920 + t * (70 + rnd(i, 13) * 90)) % 1920}px` });
  [$('f1'), $('f2')].forEach((f, i) => { const k = back((t - M.negro - .2 - .25 * i) / .35); f.style.transform = `translateY(${ultimo ? -290 * back((t - M.asoma) / .35) : 0}px) scale(${.6 + .4 * k})`; f.style.opacity = cl((t - M.negro - .2 - .25 * i) / .12) });
  window.dt = [performance.now()]; if (ne < 1) RF.render(SF, cam); if (ne < 1 || ultimo) RP.render(SP, cam);
  subs.forEach(p => { const on = t >= p.a - .06 && t < p.b; p.el.style.display = on ? 'block' : 'none'; if (!on) return; p.el.style.transform = `scale(${p.k})`; p.pal.forEach(w => { const q = back((t - w.t + .05) / .2); w.el.style.opacity = cl((t - w.t + .05) / .07); w.el.style.transform = `translateY(${30 * (1 - q)}px) scale(${.6 + .4 * q}) rotate(${p.mal ? Math.sin(t * 40 + w.t * 9) * 1.6 : 0}deg)` }) });
};
