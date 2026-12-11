"""Adaptador de Wan 2.2 en Spaces de Hugging Face (cola Gradio por HTTP). Un trabajo = un clip.

Dos perfiles, cada uno con su host exacto en el catálogo de la política:
  wan      KingNish/wan2-2-fast: texto a video.
  wan_i2v  zerogpu-aoti/wan2-2-fp8da-aoti-faster: imagen inicial + texto (se elige al pasar una imagen).

Idempotencia: cada clip tiene una clave derivada de sus parámetros. Un trabajo 'enviado' o 'desconocido'
nunca se vuelve a enviar: solo se intenta retomar su evento. Así un timeout no duplica el render.
"""
from __future__ import annotations
import json, re, time, uuid, subprocess
from pathlib import Path
from urllib.parse import quote, urlsplit
from . import politica, registro, red as http

NEGATIVO = "Bright tones, overexposed, static, blurred details, subtitles, style, works, paintings, images, static, " \
           "overall gray, worst quality, low quality, JPEG compression residue, ugly, incomplete, extra fingers"
MAX_VIDEO = 100 * 1024 * 1024
LIMITES = {"duracion": (1.0, 8.0), "lado": (256, 1024), "pasos": (1, 8)}
_REAL = re.compile(r"(?i)\b(rostro|cara|retrato|voz)\s+(real|de)\s|\b(celebridad|famos[oa]|pol[ií]tic[oa])\b")


def _dir(raiz=None, sub="trabajos") -> Path:
    d = politica.dir_estado(raiz) / sub
    d.mkdir(parents=True, exist_ok=True)
    return d


LIMITES_I2V = {"duracion": (0.5, 5.0), "pasos": (1, 8)}      # el Space admite más pasos; se topa para cuidar la cuota
MAX_IMAGEN = 10 * 1024 * 1024


def _plan_i2v(*, prompt: str, imagen: str, sin_personas_reales: bool, duracion: float, semilla: int, pasos: int,
              negativo: str, raiz=None) -> dict:
    from . import documentos, nemotron
    if not sin_personas_reales:
        raise politica.Denegado("la imagen inicial sale a un Space comunitario: declara que no muestra personas reales "
                                "(--sin-personas-reales) o no se envía")
    if not LIMITES_I2V["duracion"][0] <= duracion <= LIMITES_I2V["duracion"][1]:
        raise politica.Denegado("duración fuera del rango del Space de imagen a video (0,5 a 5 s de VIDEO)")
    if not LIMITES_I2V["pasos"][0] <= pasos <= LIMITES_I2V["pasos"][1]:
        raise politica.Denegado("pasos fuera de rango")
    f = documentos.exigir_apto_externo(imagen, raiz)
    datos = f.read_bytes() if f.is_file() and f.stat().st_size <= MAX_IMAGEN else b""
    if nemotron.tipo_imagen(datos) is None:
        raise politica.Denegado("la imagen inicial debe ser PNG o JPEG de hasta 10 MB")
    base = (raiz or politica.raiz_proyecto()).resolve()
    p = {"prompt": prompt.strip(), "duracion": round(float(duracion), 1), "semilla": int(semilla), "pasos": int(pasos),
         "negativo": negativo, "destino": "wan_i2v", "imagen": str(f.relative_to(base)),
         "imagen_sha256": registro.sha256(datos)}
    p["clave"] = registro.sha256(json.dumps(p, sort_keys=True, ensure_ascii=False))[:20]
    return p


def plan(*, prompt: str, duracion: float = 2.0, ancho: int = 832, alto: int = 480, semilla: int = 42,
         pasos: int = 4, negativo: str = NEGATIVO, imagen: str | None = None, sin_personas_reales: bool = False,
         raiz=None) -> dict:
    if not prompt.strip() or len(prompt) > 1500:
        raise politica.Denegado("prompt vacío o demasiado largo")
    if _REAL.search(prompt):
        raise politica.Denegado("el prompt alude a rostros/voces de personas reales; no se envía")
    if imagen:
        return _plan_i2v(prompt=prompt, imagen=imagen, sin_personas_reales=sin_personas_reales, duracion=duracion,
                         semilla=semilla, pasos=pasos, negativo=negativo, raiz=raiz)
    if not LIMITES["duracion"][0] <= duracion <= LIMITES["duracion"][1]:
        raise politica.Denegado("duración fuera del rango del Space (1 a 8 s de VIDEO; no son segundos de GPU)")
    for v in (ancho, alto):
        if v % 32 or not LIMITES["lado"][0] <= v <= LIMITES["lado"][1]:
            raise politica.Denegado("ancho y alto deben ser múltiplos de 32 entre 256 y 1024")
    if not LIMITES["pasos"][0] <= pasos <= LIMITES["pasos"][1]:
        raise politica.Denegado("pasos fuera de rango")
    if _REAL.search(prompt):
        raise politica.Denegado("el prompt alude a rostros/voces de personas reales; no se envía")
    p = {"prompt": prompt.strip(), "duracion": round(float(duracion), 1), "ancho": int(ancho), "alto": int(alto),
         "semilla": int(semilla), "pasos": int(pasos), "negativo": negativo}
    p["clave"] = registro.sha256(json.dumps(p, sort_keys=True, ensure_ascii=False))[:20]
    return p


def _leer(clave: str, raiz=None) -> dict | None:
    f = _dir(raiz) / f"{clave}.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else None


def _guardar(t: dict, raiz=None) -> None:
    t["actualizado"] = registro.ahora()
    f = _dir(raiz) / f"{t['clave']}.json"
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(t, indent=1, ensure_ascii=False, sort_keys=True), encoding="utf-8")
    tmp.replace(f)


def estado(clave: str | None = None, raiz=None):
    if clave:
        return _leer(clave, raiz)
    return [json.loads(f.read_text(encoding="utf-8")) for f in sorted(_dir(raiz).glob("*.json"))]


def _pausa_desde(msg: str) -> float | None:
    m = re.search(r"(\d+):(\d{2}):(\d{2})", msg or "")
    if m:
        h, mi, s = map(int, m.groups())
        return time.time() + h * 3600 + mi * 60 + s
    return None


API = "generate_video"
N_ENTRADAS = {"wan": 10, "wan_i2v": 9}


def _subir_imagen(p: dict, aut: dict, rid: str, raiz) -> dict:
    """Sube la imagen inicial al MISMO host (sin GPU ni cuota). Se revalida que el archivo no cambió desde el plan."""
    from . import documentos, nemotron
    datos = documentos.exigir_apto_externo(p["imagen"], raiz).read_bytes()
    tipo = nemotron.tipo_imagen(datos)
    if tipo is None or registro.sha256(datos) != p["imagen_sha256"]:
        raise politica.Denegado("la imagen inicial cambió desde que se planificó el clip; vuelve a planificar")
    nombre = "inicio." + tipo.split("/")[1]                         # nombre neutro: no filtra metadatos
    cuerpo, ct = nemotron._multipart("files", nombre, tipo, datos)
    r = http.solicitar("POST", f"https://{aut['host']}/gradio_api/upload?upload_id={uuid.uuid4().hex}",
                       host_permitido=aut["host"], cabeceras={"Content-Type": ct}, cuerpo=cuerpo, timeout=120, rid=rid)
    try:
        ruta = r.json()[0]
    except Exception:
        ruta = None
    if not isinstance(ruta, str) or not ruta:
        raise http.ErrorHTTP("proveedor_caido", r.estado, "la subida de la imagen no devolvió una ruta")
    return {"path": ruta, "orig_name": nombre, "mime_type": tipo, "meta": {"_type": "gradio.FileData"}}


def _fn_index(aut: dict, n_entradas: int = 10) -> int:
    """Lee /config (GET sin costo) y confirma que el esquema del Space sigue siendo el esperado antes de enviar nada."""
    r = http.solicitar("GET", f"https://{aut['host']}/config", host_permitido=aut["host"], timeout=30, max_bytes=4_000_000)
    for d in r.json().get("dependencies", []):
        if d.get("api_name") == API:
            if len(d.get("inputs", [])) != n_entradas:
                raise politica.Denegado("el esquema del Space cambió; no se envía hasta revisar el adaptador")
            return int(d["id"])
    raise politica.Denegado("el Space ya no expone generate_video; no se envía")


def _dest(t: dict) -> str:
    return (t.get("parametros") or {}).get("destino", "wan")


def _seguir(t: dict, aut: dict, timeout_s: float, raiz) -> dict:
    """Lee el flujo SSE de la sesión de cola ya aceptada. No envía nada nuevo."""
    url = f"https://{aut['host']}/gradio_api/queue/data?session_hash={quote(t['sesion'], safe='')}"
    fin = None
    try:
        for linea in http.solicitar("GET", url, host_permitido=aut["host"], cabeceras={"Accept": "text/event-stream"},
                                    timeout=timeout_s, flujo=True):
            if not linea.startswith("data:"):
                continue
            try:
                m = json.loads(linea[5:].strip())
            except Exception:
                continue
            if t.get("event_id") and m.get("event_id") not in (None, t["event_id"]):
                continue
            if m.get("msg") in ("process_completed", "unexpected_error"):
                fin = m
                break
            if m.get("msg") == "close_stream":
                break
    except http.ErrorHTTP as e:
        t["estado"], t["detalle"] = "desconocido", f"{e.clase}: {e.detalle}"[:200]
        _guardar(t, raiz)
        return t
    if fin is None:
        t["estado"], t["detalle"] = "desconocido", "el flujo terminó sin resultado"
        _guardar(t, raiz)
        return t
    salida = fin.get("output") if isinstance(fin.get("output"), dict) else {}
    if fin.get("msg") == "unexpected_error" or not fin.get("success", False):
        msg = str(salida.get("error") or fin.get("message") or fin.get("title") or "error sin detalle")[:300]
        if re.search(r"(?i)authenticate with a hugging face token", msg):
            # llamada anónima: falta el Network secret del host del Space. No es una cuota agotada del usuario.
            t["estado"] = "configuracion"
        elif re.search(r"(?i)no gpu was available", msg):
            # cola de ZeroGPU saturada: no hubo render ni consumo. Se puede reintentar más tarde; no es cuota agotada.
            t["estado"] = "sin_gpu"
        elif re.search(r"(?i)quota|zerogpu|gpu limit|exceeded", msg):
            hasta = _pausa_desde(msg)
            registro.pausar(_dest(t), hasta, msg, raiz)
            t["estado"], t["reanudar_despues"] = "cuota", hasta
        else:
            t["estado"] = "fallido"
        t["detalle"] = msg
        _guardar(t, raiz)
        return t
    try:
        datos = salida["data"]
        v = datos[0]
        archivo = v.get("video", v) if isinstance(v, dict) else {}
        ruta = archivo.get("path")
        semilla = datos[1] if len(datos) > 1 else None
    except Exception:
        ruta, semilla = None, None
    if not ruta:                                  # el render ocurrió: reenviar lo duplicaría
        t["estado"], t["detalle"] = "desconocido", "render terminado pero la respuesta no trae archivo"
        _guardar(t, raiz)
        return t
    t.update(estado="render_listo", ruta_remota=ruta, semilla_usada=semilla)
    _guardar(t, raiz)
    return _descargar(t, aut, raiz)


def validar_mp4(p: Path) -> dict:
    cab = p.read_bytes()[:12]
    if len(cab) < 12 or cab[4:8] != b"ftyp":
        raise politica.Denegado("el archivo descargado no es un MP4")
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(p)],
                         capture_output=True, text=True, timeout=60)
    if out.returncode != 0:
        raise politica.Denegado("ffprobe no pudo leer el video descargado")
    d = json.loads(out.stdout)
    vs = [s for s in d.get("streams", []) if s.get("codec_type") == "video"]
    if not vs:
        raise politica.Denegado("el archivo no contiene video")
    return {"duracion_s": round(float(d["format"].get("duration", 0)), 2), "ancho": vs[0].get("width"),
            "alto": vs[0].get("height"), "codec": vs[0].get("codec_name"), "fps": vs[0].get("avg_frame_rate")}


def _descargar(t: dict, aut: dict, raiz) -> dict:
    """Descarga inmediata desde el MISMO host. No se guarda ni registra la URL temporal."""
    url = f"https://{aut['host']}/gradio_api/file={quote(t['ruta_remota'], safe='/')}"
    try:
        r = http.solicitar("GET", url, host_permitido=aut["host"], cabeceras={"Accept": "video/mp4"},
                           timeout=180, max_bytes=MAX_VIDEO)
    except http.ErrorHTTP as e:
        t["estado"], t["detalle"] = "descarga_pendiente", f"{e.clase}"
        _guardar(t, raiz)
        return t
    destino = _dir(raiz, "salidas") / f"wan-{t['clave']}.mp4"
    destino.write_bytes(r.cuerpo)
    try:
        info = validar_mp4(destino)
    except politica.Denegado as e:                # se conserva ruta_remota: se reintenta la descarga, no el render
        destino.unlink(missing_ok=True)
        t["estado"], t["detalle"] = "descarga_pendiente", str(e)
        _guardar(t, raiz)
        return t
    t.update(estado="completo", archivo=str(destino.relative_to(politica.dir_estado(raiz).parent)),
             sha256=registro.sha256(r.cuerpo), bytes=len(r.cuerpo), video=info, detalle="")
    t.pop("ruta_remota", None)
    _guardar(t, raiz)
    return t


def generar(*, p: dict, clasificacion: str, timeout_s: float = 600, proyecto: str | None = None, raiz=None) -> dict:
    dest = p.get("destino", "wan")
    aut = politica.autorizar(destino=dest, operacion="clip", clasificacion=clasificacion, timeout_s=timeout_s,
                             proyecto_esperado=proyecto, raiz=raiz)
    politica.exigir_contenido_apto(p["prompt"], clasificacion)
    previo = _leer(p["clave"], raiz)
    base = dict(proyecto=aut["proyecto"], proveedor="huggingface-space", modelo=aut["modelo"], operacion="clip",
                costo=aut["costo"])
    if previo and previo.get("simulado") and aut["modo"] == "vivo":
        previo = None                                  # una simulación previa no bloquea el render real
    if previo:
        e = previo["estado"]
        if e == "completo":
            return {**previo, "aviso": "ya existía; no se generó de nuevo"}
        if e in ("enviado", "desconocido", "render_listo", "descarga_pendiente"):
            if aut["modo"] != "vivo" or not previo.get("sesion"):
                return {**previo, "aviso": "trabajo previo sin resolver; no se reenvía"}
            t0 = time.time()
            t = _descargar(previo, aut, raiz) if previo.get("ruta_remota") else _seguir(previo, aut, timeout_s, raiz)
            registro.anotar(raiz, **base, id=previo["id"], estado=f"reanudado:{t['estado']}",
                            duracion_s=round(time.time() - t0, 1), version_resultado=t.get("sha256", "")[:16])
            if t["estado"] != "completo":
                t["aviso"] = ("Estado desconocido: NO se reenvía para no duplicar el render. Si confirmas que no se "
                              "produjo, ejecuta 'wan descartar' y vuelve a generar.")
            return t
        if e == "cuota":
            registro.exigir_sin_pausa(dest, raiz)
    rid = uuid.uuid4().hex
    t = {"clave": p["clave"], "id": rid, "parametros": p, "estado": "preparado", "creado": registro.ahora(),
         "proyecto": aut["proyecto"]}
    if aut["modo"] == "simulacion":
        t.update(estado="simulado", simulado=True)
        _guardar(t, raiz)
        registro.anotar(raiz, **base, id=rid, estado="simulada", simulada=True, duracion_s=0)
        return {**t, "aviso": "SIMULACIÓN: no se llamó al Space ni se generó video."}
    registro.exigir_sin_pausa(dest, raiz)
    t0 = time.time()
    try:
        fn = _fn_index(aut, N_ENTRADAS[dest])
        if dest == "wan_i2v":
            datos = [_subir_imagen(p, aut, rid, raiz), p["prompt"], p["pasos"], p["negativo"], p["duracion"], 1.0, 1.0,
                     p["semilla"], False]
        else:
            datos = [None, p["prompt"], p["alto"], p["ancho"], p["negativo"], p["duracion"], 0.0, p["pasos"], p["semilla"], False]
    except http.ErrorHTTP as e:                 # aún no se envió nada: se puede reintentar más tarde
        registro.anotar(raiz, **base, id=rid, estado=e.clase, http=e.estado, nota="fallo antes de enviar")
        return {**t, "estado": "no_enviado", "detalle": f"{e.clase}: {e.detalle}"[:200]}
    t.update(sesion=uuid.uuid4().hex, estado="enviado", detalle="enviando")
    _guardar(t, raiz)                        # se persiste ANTES del envío: si el proceso muere, no se duplica
    ev = None
    try:
        r = http.solicitar("POST", f"https://{aut['host']}{aut['ruta']}", host_permitido=aut["host"],
                           cabeceras={"Content-Type": "application/json"},
                           cuerpo=json.dumps({"data": datos, "fn_index": fn, "session_hash": t["sesion"],
                                              "event_data": None, "trigger_id": None}).encode(), timeout=60, rid=rid)
        try:
            ev = r.json().get("event_id")
        except Exception:
            ev = None
    except http.ErrorHTTP as e:
        rechazo_claro = e.estado is not None and 400 <= e.estado < 500      # el Space dijo que NO lo aceptó
        if e.clase == "cuota":
            registro.pausar(dest, e.reintentar_en, e.detalle, raiz)
            t["estado"], t["detalle"] = "cuota", e.detalle
        elif rechazo_claro:
            t["estado"], t["detalle"] = "fallido", f"{e.clase} {e.estado}: {e.detalle}"[:200]
        else:                                # timeout, corte, 5xx de pasarela: pudo aceptarse. No se reenvía.
            t["estado"], t["detalle"] = "desconocido", f"{e.clase} {e.estado or ''} al enviar; no se reenvía"
        _guardar(t, raiz)
        registro.anotar(raiz, **base, id=rid, estado=e.clase, http=e.estado, duracion_s=round(time.time() - t0, 1))
        return t
    t.update(event_id=ev, detalle="" if ev else "aceptado sin identificador de evento")
    _guardar(t, raiz)
    t = _seguir(t, aut, timeout_s, raiz)
    registro.anotar(raiz, **base, id=rid, estado=t["estado"], duracion_s=round(time.time() - t0, 1),
                    uso={"video_s": t.get("video", {}).get("duracion_s")}, version_resultado=t.get("sha256", "")[:16],
                    reanudar_despues=t.get("reanudar_despues"))
    return t


def descartar(clave: str, confirmo: bool, raiz=None) -> dict:
    """Solo tras confirmación del usuario: archiva un trabajo sin resolver para permitir un nuevo intento."""
    t = _leer(clave, raiz)
    if not t:
        raise politica.Denegado("trabajo inexistente")
    if not confirmo:
        raise politica.Denegado("requiere confirmación expresa del usuario (--confirmo)")
    f = _dir(raiz) / f"{clave}.json"
    f.rename(_dir(raiz) / f"{clave}.descartado-{int(time.time())}.json.bak")
    return {"descartado": clave}
