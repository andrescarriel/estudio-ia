"""Monta una pieza de principio a fin. Desde la raíz del repo:
  python3 entregables/lum-reels-enero-9x16/montaje/montar.py <pieza> <carpeta-trabajo> [--prueba] [--solo-audio]
--prueba saca solo la hoja de revisión; --solo-audio rehace el sonido sobre el video ya renderizado.
La carpeta de trabajo necesita fonts/ con: npm i @fontsource/poppins @fontsource/ibm-plex-mono
Si realista/2B.mp4 existe, «mismo-carrito» lo usa solo; mientras no exista pone un fondo provisional y marca el archivo como borrador."""
import csv, json, pathlib, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import fondos, sonido

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
FPS, ENTRA, COLA, SR = 30, .14, .30, 44100
OSC = {'factura': .45, 'dosA': .5, 'dosB': .55, 'super': .55, 'barrio': .5, 'cafe': .72, 'formula': .72, 'resultado': .72}


def ff(*a): subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *map(str, a)], check=True)


def leer_audio(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


def linea(pieza):
    """Duraciones y tiempos de palabra a partir de la voz real."""
    P = json.loads((AQUI / 'piezas' / f'{pieza}.json').read_text())
    t, resto = 0., {}
    for e in P['escenas']:
        base = AQUI / f"voces/enero-{pieza}-{e['id']}"
        voz = 0
        if 't' in e:
            e['mp3'] = str(base) + '.mp3'
            a = json.loads(pathlib.Path(str(base) + '.alineacion.json').read_text())
            pal, prev = [], ' '
            for c, s in zip(a['characters'], a['character_start_times_seconds']):
                if not c.isspace() and prev.isspace():
                    pal.append(round(s + ENTRA, 3))
                prev = c
            e['palabras'] = pal
            voz = ENTRA + a['character_end_times_seconds'][-1] + COLA
        if 'corte' in e:
            d, resto[e['id']] = e['corte'], max(voz, e.get('min', 0)) - e['corte']
            e['cola'] = resto[e['id']]
        elif 'sigue' in e:
            d = resto[e['sigue']]
        else:
            d = max(voz, e.get('min', 0))
        e['d'] = round(d * FPS) / FPS
        e['t0'], t = round(t, 5), t + e['d']
        e['osc'] = OSC.get(e.get('g'), 0)
    P['dur'], P['fps'] = round(t, 5), FPS
    return P


def momento(e, x):
    if isinstance(x, str):
        return float(x[:-1]) * e['d'] if x.endswith('d') else e['palabras'][int(x[1:]) - 1]
    return x


def fondo(a):
    e, tex, dest = a
    ya = pathlib.Path(dest)
    clave = json.dumps([e.get(k) for k in ('clip', 'src', 'd', 'imp', 'ui', 'Z', 'marca', 'papel', 'fijo')])
    if (ya / 'clave').exists() and (ya / 'clave').read_text() == clave:
        return
    if e.get('provisional'):
        ya.mkdir(parents=True, exist_ok=True)
        im = Image.new('RGB', (1080, 1920))
        d = ImageDraw.Draw(im)
        for y in range(1920):
            k = y / 1920
            d.line((0, y, 1080, y), fill=(int(42 - 24 * k), int(84 - 45 * k), int(82 - 40 * k)))
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 40)
        d.rectangle((60, 1480, 1020, 1640), outline=(255, 205, 60), width=5)
        d.text((540, 1560), 'BORRADOR: AQUÍ VA EL PLANO 2B', font=f, fill=(255, 205, 60), anchor='mm')
        for i in range(round(e['d'] * FPS)):
            im.save(ya / f'{i:04d}.jpg', quality=90)
    else:
        fondos.escena(e, tex, dest)
    (ya / 'clave').write_text(clave)


def mezclar(P, W, sal):
    n = int(P['dur'] * SR) + 1
    voz, fx = np.zeros(n), np.zeros(n)
    for e in P['escenas']:
        if 'mp3' in e:
            x = leer_audio(e['mp3'])
            act = np.abs(x) > .02
            sonido.poner(voz, x * (.105 / np.sqrt((x[act] ** 2).mean())), e['t0'] + ENTRA)
        for nom, s in e.get('sfx', []):
            sonido.poner(fx, sonido.FX[nom](), e['t0'] + momento(e, s))
    cama = sonido.cama(P['cama'], P['dur'])
    paso = 441
    nivel = np.array([np.abs(voz[i:i + paso]).max() for i in range(0, n, paso)])
    hay = np.convolve((nivel > .02).astype(float), np.ones(35) / 35, 'same')
    baja = np.interp(np.arange(len(cama)), np.arange(len(hay)) * paso, 1 - .62 * np.clip(hay * 1.6, 0, 1))
    pistas = {'voz': voz, 'efectos': fx * .75, 'cama': cama * .20 * baja}
    datos = {}
    for nom, x in (('completa', sum(p[:min(map(len, pistas.values()))] for p in pistas.values())),
                   ('sin-musica', voz[:len(fx)] + pistas['efectos'])):
        crudo = W / f'{nom}.f32'
        x.astype(np.float32).tofile(crudo)
        ent = ['-f', 'f32le', '-ar', SR, '-ac', 1, '-i', crudo]
        m = subprocess.run(['ffmpeg', '-nostdin', *map(str, ent), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
        j = json.loads(m[m.rindex('{'):])
        g = -14 - float(j['input_i'])
        for _ in range(4):  # el limitador baja el nivel: se corrige la ganancia hasta quedar en -14 LUFS
            ff(*ent, '-af', f'volume={g}dB,alimiter=limit=0.8:attack=2:release=60:level=false', '-ac', 2, W / f'{nom}.wav')
            m = subprocess.run(['ffmpeg', '-nostdin', '-i', W / f'{nom}.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
            f = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', m)[-1])
            if abs(f) < .15:
                break
            g += f
        datos[nom] = g
    for nom, x in pistas.items():
        (x * 10 ** (datos['completa'] / 20)).clip(-1, 1).astype(np.float32).tofile(W / 'p.f32')
        ff('-f', 'f32le', '-ar', SR, '-ac', 1, '-i', W / 'p.f32', '-b:a', '160k', sal / 'audio' / f'{nom}.mp3')


def hoja(P, W, sal, cuadros, dibujos):
    """Storyboard: un cuadro por escena con tiempo, plano y texto."""
    F = lambda s, b=0: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", s)
    col, an, al = 5, 330, 587
    fil = -(-len(P['escenas']) // col)
    S = Image.new('RGB', (col * (an + 24) + 24, 100 + fil * (al + 190)), 'white')
    d = ImageDraw.Draw(S)
    d.text((24, 28), f"{P['titulo']}  ·  {P['dur']:.1f} s", font=F(34, 1), fill='#14263a')
    for i, (e, c) in enumerate(zip(P['escenas'], cuadros)):
        x, y = 24 + (i % col) * (an + 24), 100 + (i // col) * (al + 190)
        S.paste(Image.open(dibujos / f'{c:05d}.jpg').resize((an, al), Image.LANCZOS), (x, y))
        d.text((x, y + al + 8), f"{e['t0']:.1f}–{e['t0'] + e['d']:.1f} s · {e.get('clip', 'gráfico')}", font=F(20, 1), fill='#1c7a63')
        l, y2 = '', y + al + 38
        for w in (e.get('t') or ('(sigue la voz)' if 'sigue' in e else '(sin voz)')).split() + [None]:
            if w is None or d.textlength(l + w, font=F(19)) > an - 8:
                d.text((x, y2), l, font=F(19), fill='#14263a')
                l, y2 = '', y2 + 25
            l += (w or '') + ' '
    S.save(sal / 'storyboard.jpg', quality=88)


def main():
    pieza, W0 = sys.argv[1], pathlib.Path(sys.argv[2]).resolve()
    prueba, solo = '--prueba' in sys.argv, '--solo-audio' in sys.argv
    P = linea(pieza)
    W, sal = W0 / pieza, RAIZ / 'entregables' / P['id']
    for c in (W, sal / 'audio', sal / 'fotogramas'):
        c.mkdir(parents=True, exist_ok=True)
    falta = False
    tex = W0 / 'tex'
    if not (tex / 'factura.png').exists():
        subprocess.run(['node', AQUI / 'texturas.js', W0 / 'fonts/node_modules/@fontsource', tex], check=True)
    tareas = []
    for e in P['escenas']:
        clip = e.get('clip') or e.get('fondo')
        if clip:
            b = {**e, 'clip': clip, 'src': e.get('src', [1.9, 2.0])}
            if e.get('g') == 'factura':
                b.update(imp=1)
            if not (fondos.CLIPS / f'{clip}.mp4').exists():
                b['provisional'] = falta = True
                b['clip'] = 'provisional'
            e['dir'], e['cuadros'] = e['id'], round(e['d'] * FPS)
            tareas.append((b, str(tex), str(W / 'fondos' / e['id'])))
    datos = {**P, 'tex': 'file://' + str(tex), 'fondos': str(W / 'fondos')}
    if pieza == 'mismo-carrito':
        datos['precios'] = [[r['producto'], r['medida'], float(r['super_promedio']), float(r['barrio_promedio'])] for r in csv.DictReader(open(AQUI / 'precios-acodeco.csv'))]
    N = round(P['dur'] * FPS)
    dib = W / 'cuadros'
    if not solo:
        with Pool(4) as q:
            q.map(fondo, tareas, chunksize=1)
        pag = W / 'pagina.html'
        pag.write_text((AQUI / 'capa.html').read_text().replace('/*FUENTES*/', (tex / 'fuentes.css').read_text()).replace('/*DATOS*/null', json.dumps(datos, ensure_ascii=False)))
        med = [round((e['t0'] + e['d'] * (.86 if e.get('g') else .7)) * FPS) for e in P['escenas']]
        ini = [round(e['t0'] * FPS) + 2 for e in P['escenas']]
        if prueba:
            dib = W / 'prueba'
            mit = [round((e['t0'] + e['d'] * .42) * FPS) for e in P['escenas']]
            todos = sorted({0, *ini, *mit, *med})
            subprocess.run(['node', AQUI / 'render.js', pag, dib, str(N), str(FPS), ','.join(map(str, todos))], check=True)
            S = Image.new('RGB', (270 * len(ini), 480 * 3))
            for f, l in enumerate(([0] + ini[1:], mit, med)):
                for i, c in enumerate(l):
                    S.paste(Image.open(dib / f'{c:05d}.jpg').resize((270, 480)), (270 * i, 480 * f))
            S.save(W / 'revision.jpg', quality=88)
            print(pieza, P['dur'], 's', W / 'revision.jpg')
            return
        subprocess.run(['node', AQUI / 'render.js', pag, dib, str(N), str(FPS)], check=True)
        hoja(P, W, sal, med, dib)
        for e, c in zip(P['escenas'], med):
            Image.open(dib / f'{c:05d}.jpg').save(sal / 'fotogramas' / f"{P['escenas'].index(e) + 1:02d}-{e['id']}.jpg", quality=88)
        Image.open(dib / f'{med[0]:05d}.jpg').save(sal / 'portada.jpg', quality=92)
        ff('-framerate', FPS, '-i', dib / '%05d.jpg', '-frames:v', N, '-vf', 'noise=alls=3:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', 21, '-preset', 'slow',
           '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', W / 'mudo.mp4')
    mezclar(P, W, sal)
    marca = '-borrador-sin-2B' if falta else ''
    for nom, suf in (('completa', ''), ('sin-musica', '-sin-musica')):
        ff('-i', W / 'mudo.mp4', '-i', W / f'{nom}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', P['dur'], '-movflags', '+faststart', sal / f"{P['id']}{marca}{suf}.mp4")
    print(pieza, f"{P['dur']:.2f} s", 'BORRADOR: falta 2B' if falta else 'completa')


if __name__ == '__main__':
    main()
