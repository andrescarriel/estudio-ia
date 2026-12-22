"""Fondos cuadro a cuadro: toma un clip de realista/, lo ralentiza, lo lleva a 1080x1920 y compone encima lo exacto
(factura impresa sobre el papel, pantallas dibujadas sobre los teléfonos). La cámara no se mueve."""
import pathlib, subprocess
from functools import lru_cache
import numpy as np
from PIL import Image, ImageFilter

AQUI = pathlib.Path(__file__).parent
CLIPS = AQUI.parent / 'realista'
W, H, FPS = 1080, 1920, 30

# Esquinas (arriba-izq, arriba-der, abajo-der, abajo-izq) en 1080x1920
PAPEL = {'3A': [(420, 810), (732, 814), (800, 1836), (214, 1824)],
         '3B': [(336, 564), (648, 560), (898, 1740), (240, 1772)],
         '3C': [(356, 1056), (694, 1040), (868, 1834), (336, 1882)],
         '4A': [(104, 716), (380, 670), (754, 1764), (284, 1864)],
         '4C': [(324, 834), (644, 850), (760, 1696), (306, 1704)]}
# Pantallas: (momento 0..1 del clip, esquinas); se interpola entre momentos. Tipo: 'clara' u 'oscura' según el teléfono del clip.
PANTALLA = {'1F': ('clara', [(0, [(398, 712), (736, 710), (748, 1456), (404, 1462)]),
                             (.5, [(398, 712), (736, 708), (750, 1452), (406, 1460)]),
                             (1, [(400, 718), (740, 718), (746, 1464), (402, 1466)])]),
            '4B': ('oscura', [(0, [(380, 546), (746, 548), (746, 1296), (384, 1306)]),
                              (.5, [(340, 586), (708, 578), (728, 1326), (364, 1352)]),
                              (1, [(324, 594), (708, 582), (728, 1330), (360, 1364)])]),
            '3C': ('oscura', [(0, [(332, 494), (598, 478), (694, 984), (384, 1012)]),
                              (.5, [(302, 488), (616, 462), (694, 1030), (384, 1088)]),
                              (1, [(302, 518), (628, 486), (698, 1066), (388, 1126)])])}


def suave(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def ventana(Z):
    z, cx, cy = Z or (1, .5, .5)
    w, h = W / z, H / z
    return z, min(max(cx * W - w / 2, 0), W - w), min(max(cy * H - h / 2, 0), H - h)


def proyecta(img, esquinas, ss=2):
    """Lleva la textura (PIL) a las esquinas dadas. Devuelve (arreglo flotante 0..1, x0, y0)."""
    q = np.array(esquinas, float)
    x0, y0 = np.floor(q.min(0)).astype(int) - 2
    x1, y1 = np.ceil(q.max(0)).astype(int) + 2
    w, h = img.size
    d = (q - [x0, y0]) * ss
    A, b = [], []
    for (x, y), (u, v) in zip(d, [(0, 0), (w, 0), (w, h), (0, h)]):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    c = np.linalg.solve(np.array(A), np.array(b))
    r = img.transform(((x1 - x0) * ss, (y1 - y0) * ss), Image.PERSPECTIVE, c, Image.BICUBIC).reduce(ss)
    return np.asarray(r, np.float32) / 255, x0, y0


@lru_cache(None)
def textura(tex, nombre, alto):
    im = Image.open(pathlib.Path(tex) / f'{nombre}.png').convert('RGB')
    if nombre.startswith('factura'):
        im = im.crop((0, 0, 900, 2230))
    im = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
    im.putalpha(255)
    return im


def leer(clip):
    """Clip completo a 64 cuadros/s (movimiento interpolado) o a su velocidad si ya es 1080x1920."""
    f = CLIPS / f'{clip}.mp4'
    info = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,r_frame_rate',
                           '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().split(',')
    w, h = int(info[0]), int(info[1])
    n, m = map(int, info[2].split('/'))
    vf, fps = 'null', n / m
    if w < W:
        vf, fps = 'minterpolate=fps=64:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none', 64
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3), fps


def ampliar(cuadro, Z):
    """Recorta la ventana de Z y amplía a 1080x1920 con enfoque leve."""
    im = Image.fromarray(cuadro)
    s = im.height / H
    ox = (im.width - W * s) / 2
    z, x0, y0 = ventana(Z)
    caja = (ox + x0 * s, y0 * s, ox + (x0 + W / z) * s, (y0 + H / z) * s)
    im = im.resize((W, H), Image.LANCZOS, box=caja)
    if s < 1:
        im = im.filter(ImageFilter.UnsharpMask(2.4, 70, 2))
    return im


def imprimir(a, clip, tex, Z, marca, avance, cuadro_t, cual='factura'):
    """Tinta de la factura sobre el papel. Solo donde se ve papel: la mano y la lupa la tapan."""
    z, x0, y0 = ventana(Z)
    q = [((x - x0) * z, (y - y0) * z) for x, y in PAPEL[clip]]
    alto = 1700
    T = textura(tex, cual, alto)
    esc = alto / 2230
    capa = np.ones((alto, T.width, 3), np.float32)
    for i in range(2):
        if marca:
            k = 1.0 if (i == 0 or marca == 2) else avance
            y = int((90 + 81 + 53 + 73 + 400 + 100 * i) * esc)
            capa[y + 9:y + int(100 * esc) - 5, int(44 * esc):int((44 + 812 * k) * esc)] = (1., .93, .18)
    t = np.asarray(T.convert('RGB'), np.float32) / 255
    im = Image.fromarray((t * capa * 255).astype(np.uint8))
    im.putalpha(255)
    p, X, Y = proyecta(im, q)
    ya, yb, xa, xb = max(Y, 0), min(Y + p.shape[0], H), max(X, 0), min(X + p.shape[1], W)
    p = p[ya - Y:yb - Y, xa - X:xb - X]
    r = a[ya:yb, xa:xb]
    if clip == '3B':  # borra las dos franjas verticales que dibujó el modelo; la punta del marcador se queda
        yy, xx = np.mgrid[ya:yb, xa:xb] / z
        yy, xx = yy + y0, xx + x0
        punta = np.interp(cuadro_t, [0, .5, 1], [1006, 892, 872])
        zona = np.maximum(suave(498, 484, xx) * suave(840, 850, yy), suave(punta, punta + 14, yy))
        amar = suave(.13, .24, (np.minimum(r[..., 0], r[..., 1]) - r[..., 2]) / np.maximum(r.max(-1), .01)) * zona * suave(.35, .5, r[..., 1])
        limpio = (r.max(-1) > .5) & (r.max(-1) - r.min(-1) < .12 * r.max(-1))
        gris = np.stack([np.where(limpio.sum(1) > 20, np.nan_to_num(np.nanmedian(np.where(limpio, r[..., c], np.nan), axis=1)), .7) for c in range(3)], -1)[:, None, :]
        amar = np.asarray(Image.fromarray((amar * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255 * p[..., 3]
        r = r * (1 - amar[..., None]) + gris * amar[..., None]
    mx, mn = r.max(-1), r.min(-1)
    papel = suave(.30, .46, mx) * suave(.42, .30, (mx - mn) / np.maximum(mx, .01))
    m = (papel * p[..., 3])[..., None]
    a[ya:yb, xa:xb] = r * (1 - m + m * (p[..., :3] * .93 + .07))
    return a


def pantalla(a, clip, tex, nombre, Z, u, entra):
    tipo, claves = PANTALLA[clip]
    z, x0, y0 = ventana(Z)
    ts = [c[0] for c in claves]
    q = [tuple((np.interp(u, ts, [c[1][i][j] for c in claves]) - (x0, y0)[j]) * z for j in (0, 1)) for i in range(4)]
    alto = int(max(400, q[3][1] - q[0][1]) * 1.25)
    p, X, Y = proyecta(textura(tex, nombre, alto), q)
    ya, yb, xa, xb = max(Y, 0), min(Y + p.shape[0], H), max(X, 0), min(X + p.shape[1], W)
    p = p[ya - Y:yb - Y, xa - X:xb - X]
    r = a[ya:yb, xa:xb]
    if tipo == 'clara':
        m = suave(.62, .86, r.min(-1))
    else:
        # orilla interior del teléfono: esquinas redondeadas y marco
        h, w = p.shape[:2]
        m = suave(.30, .17, np.asarray(Image.fromarray((r.max(-1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255)
    m = (m * p[..., 3] * entra)[..., None]
    a[ya:yb, xa:xb] = r * (1 - m) + p[..., :3] * (.97 if tipo == 'clara' else .93) * m
    return a


def redondear(nombre, tex):
    """Para teléfonos apagados: la pantalla lleva marco negro y esquinas redondeadas."""
    from PIL import ImageDraw
    f, d = pathlib.Path(tex) / f'{nombre}.png', pathlib.Path(tex) / f'{nombre}-marco.png'
    if not d.exists():
        im = Image.open(f).convert('RGB')
        mk = Image.new('L', im.size, 0)
        ImageDraw.Draw(mk).rounded_rectangle((30, 30, im.width - 30, im.height - 30), 88, fill=255)
        Image.composite(im, Image.new('RGB', im.size, (8, 9, 9)), mk).save(d)
    return f'{nombre}-marco'


def escena(e, tex, dest, solo=None):
    """Escribe los cuadros de la escena. e: id, clip, src, d (duración) y opciones imp, marca, ui, Z."""
    dest = pathlib.Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    clip, Z, n = e['clip'], e.get('Z'), round(e['d'] * FPS)
    V, fps = leer(clip)
    ui = e.get('ui')
    if ui and PANTALLA[clip][0] == 'oscura':
        ui = redondear(ui, tex)
    for i in (solo if solo is not None else range(n)):
        k = i / max(n - 1, 1)
        s = e['src'][0] + (e['src'][1] - e['src'][0]) * k
        f = min(s * fps, len(V) - 1)
        a = np.asarray(ampliar(V[int(round(f))], Z), np.float32) / 255
        u = min(s / 2.0, 1)
        if e.get('imp'):
            a = imprimir(a, clip, tex, Z, e.get('marca'), float(np.clip((k - .12) / .5, 0, 1)), u, e.get('papel', 'factura'))
        if ui:
            a = pantalla(a, clip, tex, ui, Z, u, 1.0)
        Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(dest / f'{i:04d}.jpg', quality=93)
    return n
