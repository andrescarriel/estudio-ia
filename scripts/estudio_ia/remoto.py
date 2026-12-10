"""Cliente del servidor propio opcional. El alcance lo fija la credencial que inyecta el proxy, no el cuerpo."""
from __future__ import annotations
import base64, json
from urllib.parse import urlencode, quote
from . import politica, registro, red


def _llamar(op: str, metodo: str, ruta: str, *, clasificacion: str = "sintetico", cuerpo: dict | None = None,
            timeout_s: float = 60, raiz=None, crudo: bool = False):
    aut = politica.autorizar(destino="servidor", operacion=op, clasificacion=clasificacion, timeout_s=timeout_s, raiz=raiz)
    if aut["modo"] == "simulacion":
        return {"simulada": True, "aviso": "SIMULACIÓN: no se llamó al servidor.", "operacion": op}
    try:
        r = red.solicitar(metodo, f"https://{aut['host']}{ruta}", host_permitido=aut["host"],
                          cabeceras={"Content-Type": "application/json"} if cuerpo is not None else None,
                          cuerpo=json.dumps(cuerpo).encode() if cuerpo is not None else None, timeout=timeout_s)
    except red.ErrorHTTP as e:
        registro.anotar(raiz, proyecto=aut["proyecto"], proveedor="servidor", operacion=op, estado=e.clase, http=e.estado,
                        costo=aut["costo"])
        return {"simulada": False, "error": e.clase, "http": e.estado, "detalle": e.detalle,
                "alternativa": "el plugin sigue operativo con la memoria local del repositorio"}
    registro.anotar(raiz, proyecto=aut["proyecto"], proveedor="servidor", operacion=op, estado="ok", http=r.estado,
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
