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
        from . import gasto, orquestador
        cat = politica.DESTINOS
        d["rutas"] = {k: {"modo": pol["destinos"][k],
                          "catalogo": "candidata sin verificar (solo simulación)" if cat[k].get("candidata") else "habilitable",
                          "capacidad_demostrada": sorted(t for (r, t) in orquestador.DEMOSTRADA if r == k)} for k in cat}
        d["gasto"] = {"modo": gasto.modo(pol), "tope_real_usd": politica.PRESUPUESTO_USD, "rutas_de_pago_activas": 0}
        d["segundo_plano"] = {"servidor": pol["destinos"]["servidor"], "nube": pol["destinos"]["nube"],
                              "nota": "sin un ejecutor persistente en vivo, los trabajos dependen de la sesión"}
        from . import agente
        d["agente_ultra"] = {"modo": pol["destinos"]["agente_ultra"],
                             "datos_que_puede_leer_hasta": pol["agente"].get("clasificacion_maxima", "sintetico"),
                             **agente.estado_instalacion(),
                             "uso": "estudio agente ejecutar --tarea '…' (Nemotron Ultra edita una copia; Claude revisa el parche)"}
        d["pausas"] = registro.leer_pausas(raiz)
        filas = registro.leer(raiz)
        d["bitacora"] = {"llamadas_reales": sum(1 for f in filas if not f["simulada"]),
                         "simulaciones": sum(1 for f in filas if f["simulada"])}
    except politica.Denegado as e:
        d["proyecto"] = {"error": str(e)}
        d["salidas_externas"] = "todas bloqueadas hasta que exista una política aprobada para este repositorio"
    d["como_leer_esto"] = {"plugin_cargado": "si ves este JSON, el plugin y sus scripts cargaron (versión en 'plugin')",
                           "politica": "'proyecto' muestra la política de ESTE repositorio o por qué falta",
                           "secretos": "no se inspeccionan; solo --sondear revela un 401/403 por host",
                           "red": "'proxy_saliente' indica si hay proxy del entorno web",
                           "prueba_sintetica": "'bitacora.llamadas_reales' cuenta llamadas reales; las simulaciones no cuentan"}
    return d


SONDAS = {  # GET sin costo. Un 401/403 indica secreto ausente o sin alcance para ese host exacto.
    "nvidia_chat": ("integrate.api.nvidia.com", "/v1/models", False),
    "nvidia_ultra": ("integrate.api.nvidia.com", "/v1/models", False),
    "wan": ("kingnish-wan2-2-fast.hf.space", "/gradio_api/info", False),
    "wan_i2v": ("zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space", "/gradio_api/info", False),
    "elevenlabs": ("api.elevenlabs.io", "/v1/user/subscription", True),
}


def sondear(raiz=None) -> dict:
    """Solo destinos en modo 'vivo', pasando por la compuerta, respetando pausas y dejando bitácora."""
    out = {}
    try:
        politica.cargar(raiz)
    except politica.Denegado as e:
        return {"error": str(e)}
    prov = {"nvidia_chat": "nvidia", "nvidia_ultra": "nvidia", "wan": "wan", "wan_i2v": "wan_i2v", "elevenlabs": "elevenlabs"}
    for dest, (host, ruta, requiere_secreto) in SONDAS.items():
        try:
            aut = politica.autorizar(destino=dest, operacion="sondeo", clasificacion="publico", timeout_s=20, raiz=raiz)
            if aut["modo"] != "vivo":
                out[dest] = "en simulación: no se sondea"
                continue
            registro.exigir_sin_pausa(prov[dest], raiz)
        except politica.Denegado as e:
            out[dest] = f"sin sondeo: {e}"
            continue
        try:
            r = red.solicitar("GET", f"https://{host}{ruta}", host_permitido=aut["host"], timeout=20, max_bytes=2_000_000)
            out[dest] = f"alcanzable (HTTP {r.estado})" + ("; secreto aceptado" if requiere_secreto else
                                                           "; esta ruta no demuestra el secreto")
            registro.anotar(raiz, proyecto=aut["proyecto"], proveedor=prov[dest], operacion="sondeo", estado="ok",
                            http=r.estado, costo=aut["costo"], duracion_s=round(r.duracion, 2))
        except red.ErrorHTTP as e:
            out[dest] = f"{e.clase} (HTTP {e.estado})"
            registro.anotar(raiz, proyecto=aut["proyecto"], proveedor=prov[dest], operacion="sondeo", estado=e.clase,
                            http=e.estado, costo=aut["costo"])
    try:
        pol = politica.cargar(raiz)
        if pol["destinos"]["servidor"] == "vivo" and pol.get("servidor", {}).get("host"):
            from . import remoto
            out["servidor"] = remoto.salud(raiz)
    except politica.Denegado:
        pass
    return out
