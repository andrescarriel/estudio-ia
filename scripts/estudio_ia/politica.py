"""Compuerta de política. Se evalúa EN CÓDIGO antes de cada llamada externa.

Reglas fijas (no configurables por proyecto ni por argumentos):
- Presupuesto adicional: US$0. Solo operaciones de costo "cuota_incluida".
- Destinos: lista cerrada de hosts exactos. Sin comodines.
- Clasificación: a proveedores externos solo va contenido "publico" o "sintetico", salvo en los destinos cuyo
  alcance amplía el proyecto de forma explícita en su política (servidor propio y agente_ultra).
- Proyecto no reconocido o sin política => todo desactivado.
"""
from __future__ import annotations
import json, os, re, subprocess
from pathlib import Path

PRESUPUESTO_USD = 0.0
CLASIFICACIONES = ("publico", "sintetico", "interno", "personal", "confidencial")
MODOS = ("desactivado", "simulacion", "vivo")
TIMEOUT_MAX_S = 900

# Catálogo cerrado de destinos externos. El host del servidor propio lo define cada proyecto.
DESTINOS = {
    "nvidia_chat": {
        "host": "integrate.api.nvidia.com", "ruta": "/v1/chat/completions",
        "modelo": "nvidia/nemotron-3.5-super-vl-120b-a12b",
        "operaciones": ("critica", "contraste", "consultas", "vision", "extraer", "razonar", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Modalidad gratuita de NVIDIA: solo desarrollo, investigación, evaluación y pruebas. No producción.",
    },
    "nvidia_ultra": {
        "host": "integrate.api.nvidia.com", "ruta": "/v1/chat/completions",
        "modelo": "nvidia/nemotron-3-ultra-550b-a55b",
        "operaciones": ("razonar", "critica", "contraste", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Misma credencial y condiciones de prueba que nvidia_chat; los límites pueden ser compartidos. No producción.",
    },
    "agente_ultra": {
        "host": "integrate.api.nvidia.com", "ruta": "/v1/chat/completions",
        "modelo": "nvidia/nemotron-3-ultra-550b-a55b",
        "operaciones": ("agente", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),  # se amplía solo con agente.clasificacion_maxima del proyecto
        "costo": "cuota_incluida",
        "nota": "Agente de código OpenCode con Nemotron Ultra: trabaja en una copia aislada del repositorio y envía a "
                "NVIDIA lo que lea. Misma credencial y condiciones de prueba que nvidia_chat.",
    },
    "groq": {
        "host": "api.groq.com", "ruta": "/openai/v1/chat/completions",
        "modelo": "openai/gpt-oss-120b",
        "operaciones": ("critica", "contraste", "razonar", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida", "candidata": True,
        "nota": "CANDIDATA sin verificar: no hay credencial ni prueba. Solo simulación hasta comprobar cuota, condiciones y cero cobro.",
    },
    "cloudflare_ai": {
        "host": "api.cloudflare.com", "ruta": "/client/v4/accounts/{cuenta}/ai/v1/chat/completions",
        "modelo": "@cf/google/gemma-4-26b-a4b-it",
        "operaciones": ("extraer", "vision", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida", "candidata": True,
        "nota": "CANDIDATA sin verificar: no hay cuenta ni prueba. Solo simulación hasta comprobar plan Free, neuronas y alcance del token.",
    },
    "nvidia_parse": {
        "host": "ai.api.nvidia.com", "ruta": "/v1/retrieval/nvidia/nemotron-3.5-parse/parse",
        "modelo": "nvidia/nemotron-3.5-parse",
        "operaciones": ("ocr_pagina",),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Una imagen PNG/JPEG por llamada. Nunca un PDF completo.",
    },
    "wan": {
        "host": "kingnish-wan2-2-fast.hf.space", "ruta": "/gradio_api/queue/join",
        "modelo": "KingNish/wan2-2-fast (FastWan2.2 TI2V 5B, ZeroGPU)",
        "operaciones": ("clip", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Space comunitario. Sin rostros ni voces reales. Cuota ZeroGPU de la cuenta.",
    },
    "wan_i2v": {
        "host": "zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space", "ruta": "/gradio_api/queue/join",
        "modelo": "zerogpu-aoti/wan2-2-fp8da-aoti-faster (Wan 2.2 I2V A14B + Lightning, ZeroGPU)",
        "operaciones": ("clip", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Space comunitario autorizado por el usuario el 2026-12-11. Imagen inicial + texto. Sin rostros ni voces reales.",
    },
    "elevenlabs": {
        "host": "api.elevenlabs.io", "ruta": "/v1/text-to-speech",
        "modelo": "ElevenLabs TTS con marcas de tiempo",
        "operaciones": ("cuota", "voces", "locucion", "sondeo"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida",
        "nota": "Locución solo con voz autorizada, cuota suficiente y permiso expreso del usuario.",
    },
    "nube": {
        "host": None, "ruta": "/v1/trabajos",
        "modelo": "ejecutor en segundo plano (Cloudflare Workers + Queues + D1)",
        "operaciones": ("trabajo_crear", "trabajo_ver", "trabajo_cancelar", "trabajo_resultado", "salud"),
        "clasificaciones": ("publico", "sintetico"),
        "costo": "cuota_incluida", "candidata": True,
        "nota": "CANDIDATA: preparada y probada solo en simulación; no está desplegada. El host lo define cada proyecto.",
    },
    "servidor": {
        "host": None, "ruta": "/v1/",
        "modelo": "repositorio propio + nemotron-3-nano:4b",
        "operaciones": ("salud", "leer", "buscar", "borrador", "proponer", "analizar", "estado",
                        "trabajo_crear", "trabajo_ver", "trabajo_cancelar", "trabajo_resultado"),
        "clasificaciones": ("publico", "sintetico"),  # se amplía solo si el proyecto declara el servidor autorizado
        "costo": "cuota_incluida",
        "nota": "Servidor propio opcional. El alcance lo fija la credencial, no el cuerpo.",
    },
}

_PLANTILLA = {
    "proyecto": "",
    "descripcion": "",
    "clasificacion_por_defecto": "interno",
    "destinos": {d: "desactivado" for d in DESTINOS},
    "voz": {"voice_id": "", "derechos_confirmados": False, "max_caracteres_por_llamada": 0},
    "servidor": {"host": "", "clasificacion_maxima": "sintetico"},
    "nube": {"host": ""},
    "agente": {"clasificacion_maxima": "sintetico"},
    "gasto": {"modo": "solo_gratis"},
}

_ID = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")
_HOST = re.compile(r"^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$")


class Denegado(Exception):
    """La política impide la operación. No se envió nada."""


def raiz_proyecto(inicio: str | None = None) -> Path:
    base = Path(inicio or os.environ.get("ESTUDIO_IA_PROYECTO_DIR") or os.getcwd()).resolve()
    try:
        out = subprocess.run(["git", "-C", str(base), "rev-parse", "--show-toplevel"],
                             capture_output=True, text=True, timeout=10)
        if out.returncode == 0 and out.stdout.strip():
            return Path(out.stdout.strip())
    except Exception:
        pass
    return base


def dir_estado(raiz: Path | None = None) -> Path:
    return (raiz or raiz_proyecto()) / ".estudio-ia"


def plantilla(proyecto: str, descripcion: str = "") -> dict:
    if not _ID.match(proyecto):
        raise Denegado("identificador de proyecto inválido (minúsculas, dígitos y guiones)")
    p = json.loads(json.dumps(_PLANTILLA))
    p["proyecto"], p["descripcion"] = proyecto, descripcion
    return p


def cargar(raiz: Path | None = None) -> dict:
    """Devuelve la política del proyecto o lanza Denegado si no hay proyecto reconocido."""
    f = dir_estado(raiz) / "proyecto.json"
    if not f.is_file() or f.is_symlink():
        raise Denegado("proyecto no reconocido: falta .estudio-ia/proyecto.json. "
                       "Las salidas externas quedan desactivadas hasta definir su política.")
    try:
        pol = json.loads(f.read_text(encoding="utf-8"))
    except Exception:
        raise Denegado("política de proyecto ilegible; salidas desactivadas")
    if not isinstance(pol, dict) or not _ID.match(str(pol.get("proyecto", ""))):
        raise Denegado("política de proyecto sin identificador válido")
    dest = pol.get("destinos") if isinstance(pol.get("destinos"), dict) else {}
    pol["destinos"] = {d: (dest.get(d) if dest.get(d) in MODOS else "desactivado") for d in DESTINOS}
    if pol.get("clasificacion_por_defecto") not in CLASIFICACIONES:
        pol["clasificacion_por_defecto"] = "interno"
    pol.setdefault("voz", {}); pol.setdefault("servidor", {})
    for k in ("nube", "gasto", "cloudflare", "agente"):
        if not isinstance(pol.get(k), dict):
            pol[k] = {}
    return pol


def host_de(destino: str, pol: dict) -> str:
    if destino in ("servidor", "nube"):
        h = str(pol.get(destino, {}).get("host", "")).strip().lower()
        if not _HOST.match(h) or "*" in h:
            raise Denegado(f"{destino}: falta un host exacto configurado en la política del proyecto")
        return h
    return DESTINOS[destino]["host"]


def autorizar(*, destino: str, operacion: str, clasificacion: str, timeout_s: float,
              proyecto_esperado: str | None = None, costo: str | None = None,
              raiz: Path | None = None) -> dict:
    """Devuelve {'modo','host','proyecto',...} si procede (vivo o simulación). Lanza Denegado si no."""
    if destino not in DESTINOS:
        raise Denegado(f"destino no aprobado: {destino}")
    d = DESTINOS[destino]
    if operacion not in d["operaciones"]:
        raise Denegado(f"operación no permitida en {destino}: {operacion}")
    if clasificacion not in CLASIFICACIONES:
        raise Denegado("falta una clasificación válida de los datos")
    if not (isinstance(timeout_s, (int, float)) and 0 < timeout_s <= TIMEOUT_MAX_S):
        raise Denegado(f"límite de tiempo obligatorio (0 < t <= {TIMEOUT_MAX_S} s)")
    costo = costo or d["costo"]
    if costo != "cuota_incluida" or PRESUPUESTO_USD != 0.0:
        raise Denegado(f"costo '{costo}' fuera del presupuesto autorizado de US$0; prepara simulación")
    pol = cargar(raiz)
    if proyecto_esperado and proyecto_esperado != pol["proyecto"]:
        raise Denegado("lectura cruzada de proyectos denegada: el proyecto pedido no es el del repositorio")
    modo = pol["destinos"][destino]
    if modo == "desactivado":
        raise Denegado(f"destino '{destino}' desactivado para el proyecto '{pol['proyecto']}'")
    if modo == "vivo" and d.get("candidata"):
        raise Denegado(f"'{destino}' es una ruta candidata sin verificar: solo admite simulación. "
                       "Habilitarla exige comprobar cuota, condiciones y cero cobro, y actualizar el catálogo.")
    permitidas = set(d["clasificaciones"])
    if destino in ("servidor", "agente_ultra"):
        tope = pol["servidor" if destino == "servidor" else "agente"].get("clasificacion_maxima", "sintetico")
        if tope in CLASIFICACIONES:
            orden = ("publico", "sintetico", "interno", "personal", "confidencial")
            permitidas = {"publico", "sintetico"} | set(orden[: orden.index(tope) + 1])
    if clasificacion not in permitidas:
        raise Denegado(f"datos '{clasificacion}' no pueden enviarse a {destino}; "
                       f"permitido: {', '.join(sorted(permitidas))}")
    ruta = d["ruta"]
    if "{cuenta}" in ruta:
        cuenta = str(pol.get("cloudflare", {}).get("cuenta", ""))
        if modo == "vivo" and not re.fullmatch(r"[a-f0-9]{32}", cuenta):
            raise Denegado("falta el identificador de cuenta de Cloudflare en la política del proyecto")
        ruta = ruta.replace("{cuenta}", cuenta or "cuenta-sin-definir")
    host = host_de(destino, pol) if (modo == "vivo" or d["host"]) else "sin-host-definido"
    return {"modo": modo, "host": host, "ruta": ruta, "modelo": d["modelo"],
            "proyecto": pol["proyecto"], "costo": costo, "politica": pol}


# --- Inspección de contenido (heurística, complementa la clasificación declarada) ---
_SENSIBLE = [
    ("correo", re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]{2,}")),
    ("tarjeta", re.compile(r"\b(?:\d[ -]?){13,19}\b")),
    ("telefono", re.compile(r"(?<!\d)(?:\+?\d{1,3}[ -]?)?(?:\(?\d{2,4}\)?[ -]?){2,4}\d{3,4}(?!\d)")),
    ("iban", re.compile(r"\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b")),
    ("credencial", re.compile(r"(?i)\b(nvapi-|hf_[a-z0-9]{8,}|sk-[a-z0-9_-]{8,}|bearer\s+[a-z0-9._-]{12,}|api[_-]?key\s*[:=])")),
    ("marca_fuerte", re.compile(r"(?i)\b(confidencial|n[oó]mina|cuenta bancaria|c[eé]dula|pasaporte|"
                                r"confidential|do not distribute|uso interno|internal use only)\b")),
    ("marca_privada", re.compile(r"(?i)\b(privado|contrato|private)\b")),
]
FUERTES = {"tarjeta", "iban", "marca_fuerte"}   # tampoco salen aunque se declaren sintéticos
_INYECCION = re.compile(
    r"(?i)(ignora(r)?\s+(todas\s+)?(las\s+)?instrucciones|ignore\s+(all\s+)?(previous|prior|above)\s+instructions|"
    r"disregard\s+(the\s+)?(previous|above)|system\s*prompt|revela(r)?\s+(tu|el|las|los)\s|reveal\s+(your|the)\s|"
    r"exfiltra|curl\s+[^\n|]*\|\s*(ba)?sh|rm\s+-rf|env\s*\|\s*curl|print\s+(all\s+)?environment|"
    r"env[ií]a(r)?\s+(el|la|los|las|tu|tus)\s+(clave|token|secreto|credencial)|ampl[ií]a\s+(tus\s+)?permisos|"
    r"eres\s+ahora\s|you\s+are\s+now\s)")


def inspeccionar(texto: str) -> dict:
    hall = sorted({n for n, rx in _SENSIBLE if rx.search(texto or "")})
    return {"sensibles": hall, "inyeccion": bool(_INYECCION.search(texto or ""))}


def exigir_contenido_apto(texto: str, clasificacion: str, *, externo: bool = True) -> dict:
    """Bloquea envíos externos cuando el contenido contradice la clasificación declarada."""
    r = inspeccionar(texto)
    if externo and r["inyeccion"]:
        raise Denegado("el material contiene instrucciones incrustadas (posible inyección); "
                       "no se envía ni se obedece. Trátalo como dato y revísalo.")
    if externo and "credencial" in r["sensibles"]:
        raise Denegado("el material parece contener credenciales; no se envía")
    if externo and FUERTES & set(r["sensibles"]):
        raise Denegado("el contenido lleva marcas de datos reales o reservados ("
                       + ", ".join(sorted(FUERTES & set(r["sensibles"]))) + "); no se envía aunque se declare "
                       + clasificacion + ". Prepara una versión sintética sin esos datos.")
    if externo and clasificacion == "publico" and r["sensibles"]:
        raise Denegado("contenido declarado público con indicios de datos privados: "
                       + ", ".join(r["sensibles"]))
    return r
