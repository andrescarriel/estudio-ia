"""Monta el saludo. Desde la raíz: python3 entregables/naranjita-navidad/montaje/montar.py <trabajo> [--prueba|--solo-audio]
<trabajo>/fuentes.css: @font-face de Poppins e IBM Plex Mono (lo genera lum-reels-enero-9x16/montaje/texturas.js).
Junto a <trabajo>, una carpeta «tres» con: npm i three esbuild (3D y empaquetado, licencia MIT)."""
import json, os, pathlib, re, subprocess, sys
import numpy as np
from PIL import Image
AQUI = pathlib.Path(__file__).resolve().parent
SAL = AQUI.parent
SR, FPS = 44100, 30
rng = np.random.default_rng(5)

# toma: (factor de tono, velocidad, desde, hasta). Menos de 1 = más grave
TOMAS = {'1': (.85, 1.0, 0, 9), '2': (.85, 1.06, 0, 9), '3': (.82, 1.05, 0, 9), '4': (.76, 1.05, 0, 9), '5': (.72, 1.0, 0, 3.62),
         '6': (.88, 1.0, .10, 9), '7': (.86, 1.0, 0, 9), '8': (.84, 1.0, 0, 9), '9': (.85, 1.0, 0, 9)}


def ff(*a): return subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *map(str, a)], check=True, capture_output=True).stdout


def toma(k):
    f, v, a, b = TOMAS[k]
    ext = ',equalizer=f=110:t=q:w=1:g=4,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=6:release=90'
    x = np.frombuffer(ff('-i', AQUI / f'voces/naranjita-{k}.mp3', '-af', f'atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=44100,asetrate={44100 * f},aresample=44100,atempo={v / f}{ext}',
                         '-ac', 1, '-f', 'f32le', '-'), np.float32).astype(float)
    x *= .105 / np.sqrt((x[np.abs(x) > .02] ** 2).mean())
    al = json.loads((AQUI / f'voces/naranjita-{k}.alineacion.json').read_text())
    pal, prev, vis = [], ' ', []
    for c, s, e in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
        s, e = (s - a) / v, (e - a) / v
        if not c.isspace() and prev.isspace():
            pal.append([c, s, e])
        elif not c.isspace():
            pal[-1][0] += c
            pal[-1][2] = e
        vis.append((s, e, {'a': .3, 'á': .3, 'e': .8, 'é': .8, 'i': 1, 'í': 1, 'o': -1, 'ó': -1, 'u': -1.2, 'ú': -1.2}.get(c.lower(), 0)))
        prev = c
    q, d = [], 0
    for w in pal:  # fuera las indicaciones de actuación entre corchetes
        d += w[0].count('[')
        if d == 0:
            q.append(w)
        d -= w[0].count(']')
    return x, q, vis


V = {k: toma(k) for k in TOMAS}
L = {k: len(V[k][0]) / SR for k in V}
t = {'1': .28}
t['2'] = t['1'] + L['1'] + .12
t['3'] = t['2'] + L['2'] + .30
t['4'] = t['3'] + L['3'] + .12
t['5'] = t['4'] + L['4'] - .05
color = t['5'] + L['5']
t['6'] = color + .55
t['7'] = t['6'] + L['6'] + .30
t['8'] = t['7'] + L['7'] + .28
t['9'] = t['8'] + L['8'] + 2.75
def en(k, i): return t[k] + V[k][1][i][1]
M = dict(v2=t['2'], v2b=en('2', 9), v3=t['3'], gris0=en('3', 5), gris1=en('4', 15), trabajo=en('4', 6), mal=en('4', 10), golpe=en('4', 17), risa=t['5'], risa1=color, color=color,
         jeje=en('6', 0) - .22, v7=t['7'], v8=t['8'], fuera=t['8'] + L['8'] - .05, negro=t['8'] + L['8'] + .12, asoma=t['9'] - .32, sale=t['9'] + L['9'] - .02)
DUR = round(t['9'] + L['9'] + .55, 2)

# subtítulos: (toma, palabra inicial, palabra final, texto con *dorado y !rojo; cada ficha cubre una palabra hablada)
S = [('1', 0, 1, '*¡Feliz *Navidad'), ('1', 2, 4, 'a todos ustedes!'), ('2', 0, 2, 'Aunque este año'), ('2', 3, 5, 'me hayan hecho'), ('2', 6, 8, '*trabajar… por ustedes'), ('2', 9, 11, 'Igual, les deseo'), ('2', 12, 13, '*feliz *Navidad'),
     ('3', 0, 2, 'Quizás, para algunos'), ('3', 3, 4, 'de ustedes,'), ('3', 5, 7, 'sea la última…'), ('3', 8, 9, '!sin !mí'), ('4', 0, 3, 'Cuando se den cuenta'), ('4', 4, 7, 'de que les hago'), ('4', 8, 9, 'el *trabajo…'), ('4', 10, 14, 'todos me van a !usar'), ('4', 15, 16, 'Y luego…'), ('4', 17, 17, '!¡CONQUISTARÉ!'),
     ('5', 0, 5, '!¡JA !JA !JA !JA !JA !JA!'), ('6', 0, 1, 'Je, je…'), ('7', 0, 2, 'Todo será *mejor'), ('7', 3, 7, 'en el *2027 ~ ~'), ('8', 0, 1, '*Felicidades, *coders'), ('9', 0, 2, 'No *tan *coders'), ('9', 3, 4, 'ja, ja')]
subs = []
for k, a, b, tx in S:
    f = tx.split()
    assert len(f) == b - a + 1, (tx, b - a + 1)
    subs.append(dict(a=en(k, a), k=k, mal=int(k == '5' or (k == '4' and a >= 15)),
                     pal=[dict(p=x.lstrip('*!') if x[0] in '*!' else x, c={'*': 'g', '!': 'r'}.get(x[0], ''), t=en(k, a + i)) for i, x in enumerate(f) if x != '~']))
for i, s in enumerate(subs):
    s['b'] = min(subs[i + 1]['a'] - .06 if i + 1 < len(subs) else DUR, t[s['k']] + L[s['k']] + .28)
    if s['a'] < color:
        s['b'] = min(s['b'], color)

N = round(DUR * FPS)
voz = np.zeros(int(DUR * SR) + SR)
def poner(b, x, s, g=1.):
    i = max(0, int(s * SR))
    n = min(len(x), len(b) - i)
    if n > 0:
        b[i:i + n] += x[:n] * g
for k in V:
    poner(voz, V[k][0], t[k])
env = np.array([np.sqrt((voz[int(i / FPS * SR):int((i + 1.3) / FPS * SR)] ** 2).mean()) for i in range(N + 2)])
amp = np.clip((env - .012) / .19, 0, 1) ** .75
vis = np.zeros(N + 2)
for k in V:
    for s, e, v in V[k][2]:
        vis[max(0, int((t[k] + s) * FPS)):max(0, int((t[k] + e) * FPS)) + 1] = v
vis = np.convolve(vis, [.25, .5, .25], 'same')

# ---------- sonido ----------
def tt(d): return np.arange(int(d * SR)) / SR
def ruido(d): return rng.standard_normal(int(d * SR)).astype(float)
def banda(x, lo, hi):
    F, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def nz(x, p): return x / max(np.abs(x).max(), 1e-9) * p
def ex(d, a, k): q = tt(d); return np.minimum(q / a, 1) * np.exp(-q * k)
def caja(m, d=1.1): q, f = tt(d), 440 * 2 ** ((m - 69) / 12); return (np.sin(2 * np.pi * f * q) + .35 * np.sin(2 * np.pi * 3 * f * q) * np.exp(-q * 9) + .2 * np.sin(2 * np.pi * 5.4 * f * q) * np.exp(-q * 16)) * np.exp(-q * 4.2) * np.minimum(q / .002, 1)
def cascabel(): return nz(banda(ruido(.13), 5500, 12000) * ex(.13, .002, 34), .5)
def barrido(d, a, b, p): q = tt(d); return nz(np.sin(2 * np.pi * np.cumsum(np.geomspace(a, b, len(q))) / SR) * np.sin(np.pi * q / d) ** .6, p)
def viento(d, p): q = tt(d); return nz(banda(ruido(d), 500, 5000) * np.sin(np.pi * q / d) ** 2, p)
def golpe(p=.8): q = tt(1.8); return nz(np.sin(2 * np.pi * (38 * q + 3 * (1 - np.exp(-q * 16)))) * np.exp(-q * 2.4) + .5 * banda(ruido(1.8), 30, 420) * np.exp(-q * 2.6), p)
def clic(): return nz(banda(ruido(.08), 900, 5200) * ex(.08, .0005, 80) + .5 * np.sin(2 * np.pi * 620 * tt(.08)) * ex(.08, .001, 50), .34)
def raya():  # aguja que salta del disco
    q = tt(.42); f = 900 + 1500 * np.abs(np.sin(2 * np.pi * 4.3 * q))
    return nz(np.sin(2 * np.pi * np.cumsum(f) / SR + 3 * banda(ruido(.42), 300, 4000)) * np.minimum(1, (.42 - q) / .1) + .7 * banda(ruido(.42), 900, 6000) * np.abs(np.sin(2 * np.pi * 4.3 * q)), .42)
def pum(): return nz(banda(ruido(.5), 250, 6000) * ex(.5, .001, 20) + np.sin(2 * np.pi * 130 * tt(.5)) * ex(.5, .001, 25), .45)
def acorde(p): return nz(sum(np.pad(caja(m, 2.2), (int(i * .05 * SR), 0))[:int(2.2 * SR)] for i, m in enumerate((72, 76, 79, 84, 88))), p)

# «Jingle Bells» (1857, dominio público) en caja de música; se frena como cinta cuando llega lo malvado
JB = [(76, 1), (76, 1), (76, 2), (76, 1), (76, 1), (76, 2), (76, 1), (79, 1), (72, 1.5), (74, .5), (76, 4), (77, 1), (77, 1), (77, 1.5), (77, .5), (77, 1), (76, 1), (76, 1), (76, .5), (76, .5), (76, 1), (74, 1), (74, 1), (76, 1), (74, 2), (79, 2)]
BA = [48, 55, 48, 55, 48, 55, 48, 55, 53, 57, 48, 55, 50, 54, 55, 59]
def melodia(d):
    b, p, s, i = np.zeros(int((d + 3) * SR)), 60 / 168, 0., 0
    while s < d:
        m, n = JB[i % len(JB)]
        poner(b, caja(m), s, .5)
        s, i = s + n * p, i + 1
    for j in range(int(d / p)):
        poner(b, cascabel(), j * p, .16 if j % 2 else .26)
        if j % 2 == 0:
            poner(b, caja(BA[(j // 2) % 16], .9), j * p, .40)
    return b
mus = np.zeros(len(voz))
q = np.arange(int(M['trabajo'] * SR)) / SR
vel = np.interp(q, [0, M['gris0'], M['trabajo'] - .2, M['trabajo']], [1, 1, .45, .12])
pos = np.cumsum(vel)
base = melodia(M['trabajo'] + 1)
mus[:len(q)] = np.interp(pos, np.arange(len(base)), base) * np.interp(q, [0, .15, M['trabajo'] - .5, M['trabajo']], [0, 1, .8, 0])
fin = melodia(M['negro'] + .3 - M['v7'])
q2 = np.arange(len(fin)) / SR
poner(mus, fin * np.interp(q2, [0, .1, M['negro'] - M['v7'], M['negro'] - M['v7'] + .6], [0, 1, 1, .0]), M['v7'])
d = color - M['gris0']
q = tt(d)
grave = sum(np.sin(2 * np.pi * f * q + 2 * np.sin(2 * np.pi * .3 * q + f)) for f in (43.6, 65.4, 77.8, 87.3)) + .7 * banda(ruido(d), 40, 260)
lat = np.zeros(len(q))
for j in range(int(d / .46)):
    poner(lat, golpe(.6)[:int(.4 * SR)] * np.linspace(1, 0, int(.4 * SR)), j * .46, np.interp(j * .46, [0, d], [0, 1]))
poner(mus, (nz(grave, .55) + lat) * np.interp(q, [0, d * .55, d], [0, .7, 1.1]), M['gris0'])

fx = np.zeros(len(voz))
P = lambda x, s, g=1.: poner(fx, x, s, g)
P(barrido(.32, 240, 900, .22), 0); P(cascabel(), .30); P(cascabel(), .42); P(acorde(.25), .05)
for i in range(9): P(clic(), M['trabajo'] + i * .16)
P(viento(1.6, .25), M['mal'] - .6); P(golpe(.28), M['mal']); P(viento(.9, .4), M['golpe'] - .8); P(golpe(.5), M['golpe'])
P(raya(), color - .04); P(barrido(.2, 700, 260, .2), M['jeje']); P(pum(), M['v7'] + .35); P(acorde(.3), M['v7'] + .35)
for i, dt in enumerate((.1, .32, .5)): P(pum(), M['v8'] + dt, .8 - .15 * i)
P(viento(.4, .22), M['fuera']); P(acorde(.34), M['negro'] + .2)
for i in range(6): P(cascabel(), M['negro'] + .3 + i * .28, .4)
P(barrido(.34, 300, 1000, .22), M['asoma']); P(barrido(.3, 900, 240, .2), M['sale'])
# eco para la parte malvada
hum = voz.copy(); hum[:int(M['mal'] * SR)] = 0; hum[int(color * SR):] = 0
eco = np.zeros(len(voz))
for dl, g in ((.045, .32), (.09, .26), (.16, .2), (.25, .14), (.36, .09)):
    eco[int(dl * SR):] += hum[:-int(dl * SR)] * g
eco[int((color + .02) * SR):] = 0


def mezcla(W):
    n = int(DUR * SR)
    hay = np.convolve(np.repeat(env, SR // FPS)[:n] > .02, np.ones(8000) / 8000, 'same')
    ms = mus[:n] * .30 * (1 - .5 * np.clip(hay * 1.5, 0, 1))
    pistas = {'voz': voz[:n] + eco[:n], 'efectos': fx[:n] * .62, 'musica': ms}
    (SAL / 'audio').mkdir(exist_ok=True)
    for nom, x in (('completa', sum(pistas.values())), ('sin-musica', pistas['voz'] + pistas['efectos'])):
        x.astype(np.float32).tofile(W / 'x.f32')
        g = 0.
        for _ in range(6):
            ff('-f', 'f32le', '-ar', SR, '-ac', 1, '-i', W / 'x.f32', '-af', f'volume={g}dB,alimiter=limit=0.8:attack=2:release=60:level=false', '-ac', 2, W / f'{nom}.wav')
            m = subprocess.run(['ffmpeg', '-nostdin', '-i', W / f'{nom}.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
            f = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', m)[-1])
            if abs(f) < .15: break
            g += f
        if nom == 'completa': G = 10 ** (g / 20)
    for nom, x in pistas.items():
        (x * G).clip(-1, 1).astype(np.float32).tofile(W / 'p.f32')
        ff('-f', 'f32le', '-ar', SR, '-ac', 1, '-i', W / 'p.f32', '-b:a', '160k', SAL / 'audio' / f'{nom}.mp3')


W = pathlib.Path(sys.argv[1]).resolve()
W.mkdir(parents=True, exist_ok=True)
D = dict(m=M, subs=subs, amp=[round(float(x), 3) for x in amp], vis=[round(float(x), 2) for x in vis], fps=FPS, parpadeos=[1.9, 4.6, 7.4, 8.9, t['3'] + 1.7, t['3'] + 4, M['jeje'] + .9, t['7'] + 1.3, t['8'] + .3, t['9'] + 1.4])
TRES = W.parent / 'tres/node_modules'
subprocess.run([TRES / '.bin/esbuild', AQUI / 'escena3d.js', '--bundle', '--minify', '--charset=utf8', '--log-level=warning', f'--outfile={W / "escena.js"}'], check=True, env={**os.environ, 'NODE_PATH': str(TRES)})
pag = W / 'pagina.html'
pag.write_text((AQUI / 'escena.html').read_text().replace('/*FUENTES*/', (W / 'fuentes.css').read_text()).replace('/*DATOS*/null', json.dumps(D, ensure_ascii=False)).replace('/*ESCENA*/', (W / 'escena.js').read_text().replace('</script', '<\\/script')))
print({k: round(v, 2) for k, v in M.items()}, DUR)
if '--prueba' in sys.argv:
    T = [0, .5, 1.6, 4.6, 7.0, 9.0, t['3'] + 1, M['gris0'] + .8, M['trabajo'] + 1.3, M['mal'] + 1, M['golpe'] + .5, M['risa'] + .7, M['risa'] + 2.2, color + .1, color + .85, M['jeje'] + .5, M['v7'] + 1.2, M['v8'] + .7, M['negro'] + 1.4, M['asoma'] + 1.2]
    c = [round(x * FPS) for x in T]
    subprocess.run(['node', AQUI / 'render.js', pag, W / 'prueba', str(N), str(FPS), ','.join(map(str, c))], check=True)
    H = Image.new('RGB', (10 * 216, 2 * 384))
    for i, x in enumerate(c): H.paste(Image.open(W / 'prueba' / f'{x:05d}.jpg').resize((216, 384)), (i % 10 * 216, i // 10 * 384))
    H.save(W / 'hoja.jpg', quality=90)
    sys.exit()
if '--solo-audio' not in sys.argv:
    # --tramo=a-b rehace solo esos cuadros y vuelve a montar
    r = [x[8:].split('-') for x in sys.argv if x.startswith('--tramo=')]
    tramo = [','.join(map(str, range(int(r[0][0]), int(r[0][1]) + 1)))] if r else []
    subprocess.run(['node', AQUI / 'render.js', pag, W / 'cuadros', str(N), str(FPS)] + tramo, check=True)
    ff('-framerate', FPS, '-i', W / 'cuadros/%05d.jpg', '-frames:v', N, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', 18, '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', W / 'mudo.mp4')
mezcla(W)
for nom, s in (('completa', ''), ('sin-musica', '-sin-musica')):
    ff('-i', W / 'mudo.mp4', '-i', W / f'{nom}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', DUR, '-movflags', '+faststart', SAL / f'naranjita-navidad{s}.mp4')
