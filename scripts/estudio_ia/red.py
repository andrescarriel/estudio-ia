"""Cliente HTTPS acotado.

- Solo hosts exactos autorizados por la política; solo https; sin redirecciones.
- No lee claves de variables ni añade encabezados de autenticación: los inyecta el proxy
  del entorno (Network secrets), fuera de esta máquina. Tampoco inventa claves ficticias.
- Tiempo y tamaño limitados. Identificador único por solicitud.
- Transporte sustituible para pruebas sin red (ESTUDIO_IA_SIN_RED=1 bloquea la red real).
"""
from __future__ import annotations
import re
import json, os, time, uuid, urllib.request, urllib.error
from urllib.parse import urlsplit

PROHIBIDOS = {"authorization", "x-hf-authorization", "xi-api-key", "cookie", "proxy-authorization", "x-api-key"}
MAX_BYTES = 64 * 1024 * 1024
UA = "estudio-ia/0.1"


class ErrorHTTP(Exception):
    def __init__(self, clase: str, estado: int | None = None, detalle: str = "", reintentar_en: float | None = None):
        super().__init__(f"{clase} ({estado}): {detalle}")
        self.clase, self.estado, self.detalle, self.reintentar_en = clase, estado, detalle, reintentar_en


class Respuesta:
    def __init__(self, estado: int, cabeceras: dict, cuerpo: bytes, duracion: float, rid: str):
        self.estado, self.cabeceras, self.cuerpo, self.duracion, self.rid = estado, cabeceras, cuerpo, duracion, rid

    def json(self):
        return json.loads(self.cuerpo.decode("utf-8"))


class _SinRedireccion(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):  # nunca seguir: evitaría reenviar credenciales a otro host
        return None


_abridor = urllib.request.build_opener(_SinRedireccion)
_transporte = None  # función(metodo, url, cabeceras, cuerpo, timeout, flujo) -> (estado, cabeceras, bytes | iterador)


def usar_transporte(fn) -> None:
    global _transporte
    _transporte = fn


def _clasificar(estado: int, cab: dict, cuerpo: bytes) -> ErrorHTTP:
    txt = cuerpo[:300].decode("utf-8", "replace")
    bajo = txt.lower()
    if estado == 410 or re.search(r'"?code"?\s*[:=]\s*5028\b|\berror\s+5028\b', bajo):
        # modelo o ruta retirados del catálogo: no se reintenta ni se redirige; queda deshabilitada hasta revisión
        return ErrorHTTP("retirada", estado, "el proveedor indica que el modelo o la ruta fueron retirados")
    if estado in (401, 403):
        return ErrorHTTP("configuracion", estado, "credencial ausente, inválida o sin alcance: revisa Network secrets "
                         "del entorno para este host exacto. No se reintenta.")
    if estado == 402 or (estado == 429 and ("quota" in bajo or "credits" in bajo)) or \
            (estado == 400 and re.search(r"quota[ _]exceeded|insufficient[ _](credits|quota)|out of credits", bajo)):
        return ErrorHTTP("cuota", estado, txt[:160], _retry_after(cab))
    if estado == 429:
        return ErrorHTTP("cuota", estado, txt[:160], _retry_after(cab))
    if 300 <= estado < 400:
        return ErrorHTTP("redireccion", estado, "el destino intentó redirigir; no se sigue")
    if estado >= 500:
        return ErrorHTTP("proveedor_caido", estado, txt[:160])
    return ErrorHTTP("solicitud", estado, txt[:300])


def _retry_after(cab: dict) -> float | None:
    for k in ("retry-after", "x-ratelimit-reset", "ratelimit-reset"):
        v = cab.get(k)
        if v:
            try:
                n = float(v)
                if n != n or n in (float("inf"), float("-inf")) or n < 0:
                    continue                          # valor no finito: se ignora
                return n if n > 1e9 else time.time() + n
            except ValueError:
                try:                                  # también puede venir como fecha HTTP
                    from email.utils import parsedate_to_datetime
                    return parsedate_to_datetime(v).timestamp()
                except Exception:
                    pass
    return None


def solicitar(metodo: str, url: str, *, host_permitido: str, cabeceras: dict | None = None,
              cuerpo: bytes | None = None, timeout: float, max_bytes: int = MAX_BYTES, flujo: bool = False,
              rid: str | None = None):
    """Devuelve Respuesta (o un iterador de líneas si flujo=True). Lanza ErrorHTTP clasificado."""
    u = urlsplit(url)
    if u.scheme != "https" or (u.hostname or "").lower() != host_permitido.lower() or u.port not in (None, 443) \
            or u.username or u.password:
        raise ErrorHTTP("destino", None, "URL fuera del host exacto autorizado")
    cab = {"User-Agent": UA, "Accept": "application/json"}
    for k, v in (cabeceras or {}).items():
        if k.lower() in PROHIBIDOS:
            raise ErrorHTTP("destino", None, f"el cliente no envía '{k}': lo inyecta el proxy del entorno")
        cab[k] = v
    rid = rid or uuid.uuid4().hex
    cab["X-Request-Id"] = rid
    t0 = time.time()
    if _transporte is not None:
        estado, rc, datos = _transporte(metodo, url, cab, cuerpo, timeout, flujo)
        rc = {k.lower(): v for k, v in rc.items()}
        if estado >= 300:
            raise _clasificar(estado, rc, datos if isinstance(datos, bytes) else b"")
        if flujo:
            return datos
        return Respuesta(estado, rc, datos, time.time() - t0, rid)
    if os.environ.get("ESTUDIO_IA_SIN_RED") == "1":
        raise ErrorHTTP("sin_red", None, "red real bloqueada por ESTUDIO_IA_SIN_RED=1")
    req = urllib.request.Request(url, data=cuerpo, method=metodo, headers=cab)
    try:
        r = _abridor.open(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        rc = {k.lower(): v for k, v in e.headers.items()}
        try:
            c = e.read(4096)
        except Exception:
            c = b""
        raise _clasificar(e.code, rc, c)
    except (TimeoutError, OSError, urllib.error.URLError) as e:
        motivo = str(getattr(e, "reason", e))
        clase = "timeout" if "timed out" in motivo.lower() or isinstance(e, TimeoutError) else "proveedor_caido"
        raise ErrorHTTP(clase, None, motivo[:160])
    rc = {k.lower(): v for k, v in r.headers.items()}
    if flujo:
        def lineas():
            limite = t0 + timeout
            try:
                with r:
                    for cruda in r:
                        yield cruda.decode("utf-8", "replace").rstrip("\r\n")
                        if time.time() > limite:
                            raise ErrorHTTP("timeout", None, "flujo excedió el límite de tiempo")
            except (TimeoutError, OSError) as e:
                raise ErrorHTTP("timeout", None, str(e)[:160])
        return lineas()
    try:
        with r:
            datos = r.read(max_bytes + 1)
    except (TimeoutError, OSError) as e:
        raise ErrorHTTP("timeout", None, str(e)[:160])
    if len(datos) > max_bytes:
        raise ErrorHTTP("tamano", r.status, "respuesta mayor al límite")
    return Respuesta(r.status, rc, datos, time.time() - t0, rid)
