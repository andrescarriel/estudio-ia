"""Cliente del servidor propio opcional. El alcance lo fija la credencial que inyecta el proxy, no el cuerpo."""
from __future__ import annotations
import base64, json
from urllib.parse import urlencode, quote
from . import politica, registro, red


def _llamar(op: str, metodo: str, ruta: str, *, clasificacion: str = "sintetico", cuerpo: dict | None = None,
            timeout_s: float = 60, raiz=None, crudo: bool = False, destino: str = "servidor"):
    aut = politica.autorizar(destino=destino, operacion=op, clasificacion=clasificacion, timeout_s=timeout_s, raiz=raiz)
    if aut["modo"] == "simulacion":
        return {"simulada": True, "aviso": f"SIMULACIÓN: no se llamó a {destino}.", "operacion": op}
    try:
        r = red.solicitar(metodo, f"https://{aut['host']}{ruta}", host_permitido=aut["host"],
                          cabeceras={"Content-Type": "application/json"} if cuerpo is not None else None,
                          cuerpo=json.dumps(cuerpo).encode() if cuerpo is not None else None, timeout=timeout_s)
    except red.ErrorHTTP as e:
        registro.anotar(raiz, proyecto=aut["proyecto"], proveedor=destino, operacion=op, estado=e.clase, http=e.estado,
                        costo=aut["costo"])
        return {"simulada": False, "error": e.clase, "http": e.estado, "detalle": e.detalle,
                "alternativa": "el plugin sigue operativo con la memoria local del repositorio"}
    registro.anotar(raiz, proyecto=aut["proyecto"], proveedor=destino, operacion=op, estado="ok", http=r.estado,
                    duracion_s=round(r.duracion, 2), costo=aut["costo"])
    return r.cuerpo if crudo else r.json()


def salud(raiz=None):
    return _llamar("salud", "GET", "/v1/salud", raiz=raiz)


def buscar(q: str, raiz=None):
    return _llamar("buscar", "GET", "/v1/buscar?" + urlencode({"q": q}), raiz=raiz)


def leer(doc_id: str, version: int | None = None, raiz=None):
    return _llamar("leer", "GET", f"/v1/documentos/{quote(doc_id, safe='')}" + (f"?version={int(version)}" if version else ""),
                   raiz=raiz)


def borrador(*, titulo: str, tipo: str, texto: str | None = None, archivo: str | None = None, clasificacion: str,
             procedencia: dict | None = None, de: str | None = None, raiz=None):
    cuerpo = {"titulo": titulo, "tipo": tipo, "clasificacion": clasificacion, "procedencia": procedencia or {}, "de": de}
    if archivo:
        from . import documentos
        p = documentos.ruta_segura(archivo, raiz)
        cuerpo.update(nombre=p.name, contenido_b64=base64.b64encode(p.read_bytes()).decode())
    else:
        cuerpo.update(nombre="nota.txt", contenido_b64=base64.b64encode((texto or "").encode()).decode())
    return _llamar("borrador", "POST", "/v1/borradores", clasificacion=clasificacion, cuerpo=cuerpo, timeout_s=120, raiz=raiz)


def proponer(doc_id: str, nota: str = "", raiz=None):
    return _llamar("proponer", "POST", f"/v1/documentos/{quote(doc_id, safe='')}/proponer", cuerpo={"nota": nota}, raiz=raiz)


def analizar(doc_id: str, tarea: str, raiz=None):
    return _llamar("analizar", "POST", "/v1/analisis", cuerpo={"documento": doc_id, "tarea": tarea}, raiz=raiz)


def estado(trabajo: str, raiz=None):
    return _llamar("estado", "GET", f"/v1/analisis/{quote(trabajo, safe='')}", raiz=raiz)


# ---------- segundo plano: mismo contrato /v1/trabajos en el servidor propio y en el ejecutor en la nube ----------
TAREAS_FONDO = ("clasificar", "resumir", "compromisos", "inconsistencias", "objeciones")


def trabajo_enviar(*, destino: str, tarea: str, texto: str, clasificacion: str, cliente_id: str | None = None,
                   vence_horas: float = 72, raiz=None) -> dict:
    """Deja un trabajo cerrado en un ejecutor persistente. Reenviar con el mismo cliente_id devuelve el mismo trabajo."""
    if destino not in ("servidor", "nube"):
        raise politica.Denegado("el segundo plano solo admite los destinos 'servidor' o 'nube'")
    if tarea not in TAREAS_FONDO:
        raise politica.Denegado("tarea no admitida: " + ", ".join(TAREAS_FONDO))
    politica.exigir_contenido_apto(texto, clasificacion)
    cid = cliente_id or "auto-" + registro.sha256(tarea + "\n" + texto)[:24]
    r = _llamar("trabajo_crear", "POST", "/v1/trabajos", clasificacion=clasificacion, destino=destino, raiz=raiz,
                cuerpo={"cliente_id": cid, "tarea": tarea, "texto": texto, "clasificacion": clasificacion,
                        "vence_horas": vence_horas})
    if isinstance(r, dict):
        r.setdefault("cliente_id", cid)
        if r.get("error") in ("timeout", "proveedor_caido"):
            r["aviso"] = "no se sabe si el ejecutor lo aceptó: repite con el MISMO cliente_id, que no duplica"
    return r


def trabajo_ver(destino: str, trabajo: str, raiz=None):
    return _llamar("trabajo_ver", "GET", f"/v1/trabajos/{quote(trabajo, safe='')}", destino=destino, raiz=raiz)


def trabajo_cancelar(destino: str, trabajo: str, raiz=None):
    return _llamar("trabajo_cancelar", "POST", f"/v1/trabajos/{quote(trabajo, safe='')}/cancelar", cuerpo={}, destino=destino, raiz=raiz)
