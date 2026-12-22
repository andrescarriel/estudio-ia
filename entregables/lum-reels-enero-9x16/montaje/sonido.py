"""Efectos por evento y cama musical, sintetizados por código (sin muestras ni licencias). Todo a 44.1 kHz, mono, flotante."""
import numpy as np
SR = 44100
rng = np.random.default_rng(7)


def t_(d): return np.arange(int(d * SR)) / SR
def ruido(d): return rng.standard_normal(int(d * SR)).astype(float)


def banda(x, lo, hi):
    F = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(F * g, len(x))


def env(d, a, k): t = t_(d); return np.minimum(t / a, 1) * np.exp(-t * k)
def norm(x, p): return x / max(np.abs(x).max(), 1e-9) * p


def clic():
    x = banda(ruido(.12), 1500, 7000) * env(.12, .0005, 90)
    x[int(.035 * SR):] += .5 * (banda(ruido(.12), 700, 3500) * env(.12, .0005, 120))[:len(x) - int(.035 * SR)]
    zum = np.sin(2 * np.pi * 120 * t_(.5)) * env(.5, .02, 9) * .10
    return norm(np.concatenate([x, np.zeros(len(zum) - len(x))]) + zum, .55)


def golpe(): t = t_(.9); return norm(np.sin(2 * np.pi * (46 * t + 22 * (1 - np.exp(-t * 18)) / 1.8)) * env(.9, .003, 5.5) + .18 * banda(ruido(.9), 60, 500) * env(.9, .002, 22), .62)


def sello():
    t = t_(.55)
    x = np.sin(2 * np.pi * (78 * t + 5 * (1 - np.exp(-t * 40)))) * env(.55, .001, 15) + .5 * banda(ruido(.55), 200, 2600) * env(.55, .0008, 48)
    return norm(x, .85)


def papel(): d = .42; t = t_(d); return norm(banda(ruido(d), 1800, 9000) * np.sin(np.pi * t / d) ** 1.5 * (.55 + .45 * np.abs(np.sin(2 * np.pi * 11 * t + np.sin(40 * t)))), .20)
def marcador(): d = .6; t = t_(d); return norm(banda(ruido(d), 900, 4200) * np.sin(np.pi * t / d) + .12 * np.sin(2 * np.pi * (1500 * t + 160 * t ** 2)) * np.sin(np.pi * t / d) ** 2, .17)
def pop(): t = t_(.14); return norm(np.sin(2 * np.pi * (420 * t + 1900 * t ** 2)) * env(.14, .002, 34), .32)
def tic(): t = t_(.1); return norm(np.sin(2 * np.pi * 1250 * t) * env(.1, .0006, 60) + .3 * banda(ruido(.1), 2000, 8000) * env(.1, .0004, 150), .42)
def beep(): t = t_(.13); return norm(np.sin(2 * np.pi * 1980 * t) * np.minimum(1, np.minimum(t / .004, (.13 - t) / .01)), .24)
def caja(): t = t_(.09); return norm(np.sin(2 * np.pi * 2350 * t) * env(.09, .001, 42) + .4 * banda(ruido(.09), 1500, 6000) * env(.09, .0005, 110), .16)
def moneda(): t = t_(.8); return norm(sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((1568, 1, 7), (2349, .8, 8), (3951, .35, 13), (5274, .2, 18))) * np.minimum(t / .001, 1), .30)


def carrito():
    d = 1.7
    t = t_(d)
    x = banda(ruido(d), 90, 900) * .7
    for k in np.cumsum(rng.uniform(.05, .12, 18)):
        i = int(k * SR)
        c = banda(ruido(.05), 2200, 8000) * env(.05, .0005, 90) * rng.uniform(.4, 1.3)
        x[i:i + len(c)] += c[:max(0, len(x) - i)]
    return norm(x * np.minimum(1, np.minimum(t / .1, (d - t) / .5)), .20)


FX = {f.__name__: f for f in (clic, golpe, sello, papel, marcador, pop, tic, beep, caja, moneda, carrito)}


def cuerda(f, d, brillo=.5):
    """Cuerda pulsada: suma de armónicos con caída propia."""
    t = t_(d)
    return sum(np.sin(2 * np.pi * f * n * t * (1 + .0002 * n * n)) * np.exp(-t * (2.2 + 1.5 * n)) * brillo ** (n - 1) for n in range(1, 8)) * np.minimum(t / .003, 1)


def marimba(f, d=.7): t = t_(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .28 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 22)) * np.minimum(t / .002, 1)
def nota(m): return 440 * 2 ** ((m - 69) / 12)


def poner(b, x, s, g=1.):
    i = int(s * SR)
    n = min(len(x), len(b) - i)
    if n > 0:
        b[i:i + n] += x[:n] * g


def cama(tipo, dur):
    b = np.zeros(int(dur * SR))
    if tipo == 'noir':  # contrabajo pulsado, escobilla y un acorde grave sostenido
        p = 60 / 84
        bajo = [45, 48, 52, 51, 50, 53, 57, 56, 45, 48, 52, 54, 52, 50, 47, 44]
        ac = [(57, 60, 64, 71), (50, 57, 65, 69), (57, 60, 64, 66), (52, 56, 62, 71)]
        for k in range(int(dur / p) + 1):
            poner(b, cuerda(nota(bajo[k % 16] - 12), 1.2, .62), k * p, .50)
            poner(b, banda(ruido(.22), 3500, 9500) * np.sin(np.pi * t_(.22) / .22) ** 2, k * p, .020)
            if k % 2:
                poner(b, banda(ruido(.07), 5000, 11000) * env(.07, .001, 55), k * p, .05)
            if k % 4 == 0:
                t = t_(4 * p)
                e = np.sin(np.pi * t / t[-1]) ** .7
                for m in ac[(k // 4) % 4]:
                    poner(b, np.sin(2 * np.pi * nota(m) * t + .6 * np.sin(2 * np.pi * 4.6 * t)) * e, k * p, .030)
    else:  # marimba, bajo y maraca, con aire tropical
        p = 60 / 104 / 2
        mel = [72, None, 76, 79, None, 76, None, 74, 77, None, 81, 77, None, 74, None, 71]
        baj = [48, None, None, 55, None, None, 52, None, 53, None, None, 57, None, None, 55, None]
        for k in range(int(dur / p) + 1):
            if mel[k % 16]:
                poner(b, marimba(nota(mel[k % 16])), k * p, .20)
            if baj[k % 16]:
                poner(b, cuerda(nota(baj[k % 16] - 12), .8, .45), k * p, .42)
            poner(b, banda(ruido(.06), 4500, 11000) * env(.06, .004, 50), k * p, .06 if k % 2 else .035)
    s = np.minimum(1, np.minimum(np.arange(len(b)) / (.4 * SR), (len(b) - np.arange(len(b))) / (1.1 * SR)))
    return norm(b, .5) * s
