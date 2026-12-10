"""Diagnóstico de solo lectura. Por defecto no consume inferencia ni créditos: solo inspección local.
Con sondeo=True hace peticiones GET sin costo a rutas públicas/de estado; nunca genera texto, video ni voz."""
from __future__ import annotations
import os, shutil, sqlite3, sys
from . import politica, registro, red, VERSION


def _fts5() -> bool:
    try:
        sqlite3.connect(":memory:").execute("create virtual table t using fts5(x)")
        return True
    except Exception:
        return False


def _mod(n: str) -> bool:
    try:
        __import__(n)
        return True
    except Exception:
        return False


def local(raiz=None) -> dict:
    d = {"plugin": VERSION, "python": sys.version.split()[0],
         "entorno_web": os.environ.get("CLAUDE_CODE_REMOTE") == "true" or bool(os.environ.get("CLAUDE_CODE_REMOTE")),
         "proxy_saliente": bool(os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")),
         "herramientas": {"ffmpeg": bool(shutil.which("ffmpeg")), "ffprobe": bool(shutil.which("ffprobe")),
                          "sqlite_fts5": _fts5(), "openpyxl": _mod("openpyxl"), "pypdf": _mod("pypdf")},
         "presupuesto_usd": politica.PRESUPUESTO_USD, "consumo_inferencia": "ninguno"}
    try:
        pol = politica.cargar(raiz)
        d["proyecto"] = {"id": pol["proyecto"], "destinos": pol["destinos"],
                         "clasificacion_por_defecto": pol["clasificacion_por_defecto"],
                         "voz_configurada": bool(pol.get("voz", {}).get("voice_id")),
                         "servidor_configurado": bool(pol.get("servidor", {}).get("host"))}
        d["pausas"] = registro.leer_pausas(raiz)
        filas = registro.leer(raiz)
        d["bitacora"] = {"llamadas_reales": sum(1 for f in filas if not f["simulada"]),
                         "simulaciones": sum(1 for f in filas if f["simulada"])}
    except politica.Denegado as e:
        d["proyecto"] = {"error": str(e)}
    return d


SONDAS = {  # GET sin costo. Un 401/403 indica secreto ausente o sin alcance para ese host exacto.
    "nvidia_chat": ("integrate.api.nvidia.com", "/v1/models", False),
    "wan": ("kingnish-wan2-2-fast.hf.space", "/gradio_api/info", False),
    "elevenlabs": ("api.elevenlabs.io", "/v1/user/subscription", True),
}


def sondear(raiz=None) -> dict:
    out = {}
    try:
        pol = politica.cargar(raiz)
    except politica.Denegado as e:
        return {"error": str(e)}
    for dest, (host, ruta, requiere_secreto) in SONDAS.items():
        if pol["destinos"][dest] == "desactivado":
            out[dest] = "desactivado por política (sin sondeo)"
            continue
        try:
            r = red.solicitar("GET", f"https://{host}{ruta}", host_permitido=host, timeout=20, max_bytes=2_000_000)
            out[dest] = f"alcanzable (HTTP {r.estado})" + ("; secreto aceptado" if requiere_secreto else
                                                           "; esta ruta no demuestra el secreto")
        except red.ErrorHTTP as e:
            out[dest] = f"{e.clase} (HTTP {e.estado})"
    if pol["destinos"]["servidor"] != "desactivado" and pol.get("servidor", {}).get("host"):
        from . import remoto
        out["servidor"] = remoto.salud(raiz)
    return out
