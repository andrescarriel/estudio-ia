"""Edición con FFmpeg/ffprobe: montaje, maqueta etiquetada, subtítulos y verificación."""
from __future__ import annotations
import json, shutil, subprocess, tempfile
from pathlib import Path
from . import politica

FUENTES = ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
           "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf")


def _run(args: list[str], t: int = 600) -> subprocess.CompletedProcess:
    r = subprocess.run(args, capture_output=True, text=True, timeout=t)
    if r.returncode != 0:
        raise politica.Denegado("ffmpeg falló: " + r.stderr.strip().splitlines()[-1][:300] if r.stderr.strip() else "ffmpeg falló")
    return r


def herramientas() -> dict:
    return {"ffmpeg": bool(shutil.which("ffmpeg")), "ffprobe": bool(shutil.which("ffprobe")),
            "fuente": next((f for f in FUENTES if Path(f).exists()), None)}


def sondear(p: str) -> dict:
    r = _run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", p], 60)
    d = json.loads(r.stdout)
    s = d.get("streams", [])
    v = next((x for x in s if x["codec_type"] == "video"), None)
    return {"duracion_s": round(float(d["format"].get("duration", 0)), 2), "bytes": int(d["format"].get("size", 0)),
            "video": v and {"codec": v["codec_name"], "ancho": v["width"], "alto": v["height"],
                            "fps": v.get("avg_frame_rate"), "aspecto": f"{v['width']}:{v['height']}"},
            "audio": [x["codec_name"] for x in s if x["codec_type"] == "audio"],
            "subtitulos": [x["codec_name"] for x in s if x["codec_type"] == "subtitle"]}


def _esc(t: str) -> str:
    return t.replace("\\", "\\\\").replace(":", "\\:").replace("'", "’").replace("%", "\\%").replace(",", "\\,")


def _partir(t: str, n: int = 38) -> str:
    out, lin = [], ""
    for w in t.split():
        if len(lin) + len(w) + 1 > n and lin:
            out.append(lin); lin = w
        else:
            lin = (lin + " " + w).strip()
    return "\n".join(out + [lin])[:400]


def maqueta(planos: list[dict], salida: str, ancho: int = 1280, alto: int = 720, fps: int = 24) -> dict:
    """Genera un animatic con tarjetas de texto. Siempre rotulado MAQUETA: no es material generado por Wan."""
    fuente = herramientas()["fuente"]
    if not fuente:
        raise politica.Denegado("no hay fuente tipográfica para rotular la maqueta")
    tmp = Path(tempfile.mkdtemp(prefix="maq-"))
    partes = []
    for i, pl in enumerate(planos, 1):
        f = tmp / f"p{i:02d}.mp4"
        txt = tmp / f"p{i:02d}.txt"
        txt.write_text(_partir(f"Plano {i}: {pl.get('accion', '')}"), encoding="utf-8")
        vf = (f"drawtext=fontfile={fuente}:text='MAQUETA · no generado por Wan':fontcolor=yellow:fontsize={alto // 24}:x=30:y=24,"
              f"drawtext=fontfile={fuente}:textfile={txt}:fontcolor=white:fontsize={alto // 18}:x=(w-text_w)/2:y=(h-text_h)/2:line_spacing=12")
        _run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
              f"color=c=0x20242c:s={ancho}x{alto}:r={fps}:d={float(pl.get('duracion', 3))}", "-vf", vf,
              "-c:v", "libx264", "-pix_fmt", "yuv420p", str(f)])
        partes.append(str(f))
    r = montar(partes, salida, ancho=ancho, alto=alto, fps=fps)
    shutil.rmtree(tmp, ignore_errors=True)
    return {**r, "maqueta": True, "aviso": "MAQUETA rotulada en pantalla; no presentarla como generada por Wan."}


def montar(clips: list[str], salida: str, *, audio: str | None = None, srt: str | None = None, ancho: int = 1280,
           alto: int = 720, fps: int = 24, quemar_subtitulos: bool = False, rotulos: list[dict] | None = None) -> dict:
    """Une clips normalizados; añade locución y subtítulos (pista o quemados) y rótulos verificados."""
    if not clips:
        raise politica.Denegado("no hay clips que montar")
    for c in clips + [x for x in (audio, srt) if x]:
        if not Path(c).is_file():
            raise politica.Denegado(f"no existe: {Path(c).name}")
    args = ["ffmpeg", "-y", "-v", "error"]
    for c in clips:
        args += ["-i", c]
    n = len(clips)
    fc = "".join(f"[{i}:v]scale={ancho}:{alto}:force_original_aspect_ratio=decrease,pad={ancho}:{alto}:(ow-iw)/2:(oh-ih)/2,"
                 f"setsar=1,fps={fps},format=yuv420p[v{i}];" for i in range(n))
    fc += "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[vc]"
    ult = "vc"
    fuente = herramientas()["fuente"]
    for k, ro in enumerate(rotulos or []):
        if not fuente:
            raise politica.Denegado("sin fuente para rótulos")
        fc += (f";[{ult}]drawtext=fontfile={fuente}:text='{_esc(str(ro['texto']))}':fontcolor=white:fontsize={alto // 20}:"
               f"box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h*0.80:"
               f"enable='between(t\\,{float(ro['desde'])}\\,{float(ro['hasta'])})'[r{k}]")
        ult = f"r{k}"
    if srt and quemar_subtitulos:
        fc += f";[{ult}]subtitles={_esc(str(Path(srt).resolve()))}[vs]"
        ult = "vs"
    idx = n
    if audio:
        args += ["-i", audio]; ia = idx; idx += 1
    if srt and not quemar_subtitulos:
        args += ["-i", srt]; isub = idx; idx += 1
    args += ["-filter_complex", fc, "-map", f"[{ult}]"]
    if audio:
        args += ["-map", f"{ia}:a", "-c:a", "aac", "-b:a", "160k"]
    if srt and not quemar_subtitulos:
        args += ["-map", f"{isub}:s", "-c:s", "mov_text", "-metadata:s:s:0", "language=spa"]
    Path(salida).parent.mkdir(parents=True, exist_ok=True)
    args += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-movflags", "+faststart", salida]
    _run(args)
    return {"salida": salida, **sondear(salida)}


def verificar(p: str, *, duracion: float | None = None, aspecto: str | None = None, audio: bool | None = None,
              subtitulos: bool | None = None, fotogramas: int = 0, dir_fotogramas: str | None = None) -> dict:
    s = sondear(p)
    _run(["ffmpeg", "-v", "error", "-i", p, "-f", "null", "-"])          # decodifica completo: reproducible
    ok, fallos = True, []
    if duracion is not None and abs(s["duracion_s"] - duracion) > max(0.5, duracion * 0.05):
        fallos.append(f"duración {s['duracion_s']} s; esperada {duracion} s")
    if aspecto and s["video"]:
        a, b = map(int, aspecto.split(":"))
        if abs(s["video"]["ancho"] / s["video"]["alto"] - a / b) > 0.01:
            fallos.append(f"aspecto {s['video']['aspecto']}; esperado {aspecto}")
    if audio is not None and bool(s["audio"]) != audio:
        fallos.append("audio presente" if s["audio"] else "falta audio")
    if subtitulos is not None and bool(s["subtitulos"]) != subtitulos:
        fallos.append("faltan subtítulos" if subtitulos else "subtítulos inesperados")
    capturas = []
    if fotogramas and s["duracion_s"] > 0:
        d = Path(dir_fotogramas or tempfile.mkdtemp(prefix="fot-"))
        d.mkdir(parents=True, exist_ok=True)
        for i in range(fotogramas):
            t = s["duracion_s"] * (i + 0.5) / fotogramas
            f = d / f"fotograma-{i + 1:02d}.png"
            _run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", p, "-frames:v", "1", str(f)])
            capturas.append(str(f))
    return {**s, "decodificacion_completa": True, "correcto": not fallos, "fallos": fallos, "fotogramas": capturas,
            "no_inspeccionado": "contenido visual y sincronía labial: revisar los fotogramas extraídos"}
