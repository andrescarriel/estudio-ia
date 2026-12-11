#!/usr/bin/env python3
"""Modo directo: envía un trabajo cerrado al ejecutor propio (servidor o Worker), consulta, cancela y recupera el resultado.

No usa Claude ni ningún otro servicio: solo habla con la URL del ejecutor. Sirve desde cualquier máquina con Python 3.
La credencial se lee de un archivo con permisos restringidos o de la variable ESTUDIO_TOKEN; nunca se imprime.

  python3 directo.py --url https://mi-ejecutor.example --token-archivo ~/.estudio-token enviar --tarea resumir --clasificacion sintetico --archivo nota.txt --cliente-id informe-2026-12
  python3 directo.py --url ... --token-archivo ... ver <trabajo>
  python3 directo.py --url ... --token-archivo ... esperar <trabajo> --segundos 600
  python3 directo.py --url ... --token-archivo ... cancelar <trabajo>
"""
import argparse, hashlib, json, os, stat, sys, time, urllib.request, urllib.error
from urllib.parse import urlsplit

TAREAS = ("clasificar", "resumir", "compromisos", "inconsistencias", "objeciones")


class _SinRedireccion(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):          # nunca se sigue: evitaría reenviar la credencial a otro host
        return None


_ABRIDOR = urllib.request.build_opener(_SinRedireccion)


def token(a) -> str:
    if a.token_archivo:
        p = os.path.expanduser(a.token_archivo)
        if stat.S_IMODE(os.stat(p).st_mode) & 0o077:
            sys.exit("el archivo de la credencial debe ser legible solo por ti: chmod 600 " + p)
        return open(p, encoding="utf-8").read().strip()
    t = os.environ.get("ESTUDIO_TOKEN", "").strip()
    if not t:
        sys.exit("falta la credencial: usa --token-archivo o la variable ESTUDIO_TOKEN")
    return t


def llamar(a, metodo: str, ruta: str, cuerpo: dict | None = None) -> dict:
    u = urlsplit(a.url)
    if u.scheme != "https" and u.hostname not in ("127.0.0.1", "localhost"):
        sys.exit("la URL del ejecutor debe ser https")
    req = urllib.request.Request(a.url.rstrip("/") + ruta, method=metodo,
                                 data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
                                 headers={"Authorization": "Bearer " + token(a), "Content-Type": "application/json"})
    try:
        with _ABRIDOR.open(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        try:
            det = json.loads(e.read()).get("error", "")
        except Exception:
            det = ""
        return {"error": e.code, "detalle": str(det)[:200]}
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return {"error": "sin_conexion", "detalle": str(getattr(e, "reason", e))[:120],
                "aviso": "si era un envío, repítelo con el MISMO --cliente-id: no se duplica"}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--url", default=os.environ.get("ESTUDIO_URL", ""), help="URL base del ejecutor")
    ap.add_argument("--token-archivo")
    sub = ap.add_subparsers(dest="cmd", required=True)
    x = sub.add_parser("enviar"); x.add_argument("--tarea", required=True, choices=TAREAS)
    x.add_argument("--archivo", required=True); x.add_argument("--cliente-id"); x.add_argument("--vence-horas", type=float, default=72)
    x.add_argument("--clasificacion", required=True, choices=("publico", "sintetico"),
                   help="declaración obligatoria: el ejecutor personal solo recibe datos públicos o sintéticos")
    for n in ("ver", "cancelar"):
        sub.add_parser(n).add_argument("trabajo")
    x = sub.add_parser("esperar"); x.add_argument("trabajo"); x.add_argument("--segundos", type=float, default=600)
    a = ap.parse_args()
    if not a.url:
        sys.exit("falta --url o la variable ESTUDIO_URL")
    if a.cmd == "enviar":
        texto = open(a.archivo, encoding="utf-8", errors="replace").read()
        cid = a.cliente_id or "auto-" + hashlib.sha256((a.tarea + "\n" + texto).encode()).hexdigest()[:24]
        r = llamar(a, "POST", "/v1/trabajos", {"cliente_id": cid, "tarea": a.tarea, "texto": texto, "clasificacion": a.clasificacion,
                                              "vence_horas": a.vence_horas})
        r.setdefault("cliente_id", cid)
    elif a.cmd == "ver":
        r = llamar(a, "GET", f"/v1/trabajos/{a.trabajo}")
    elif a.cmd == "cancelar":
        r = llamar(a, "POST", f"/v1/trabajos/{a.trabajo}/cancelar")
    else:
        fin = time.time() + a.segundos
        while True:
            r = llamar(a, "GET", f"/v1/trabajos/{a.trabajo}")
            if r.get("error") or r.get("estado") not in ("en_cola", "en_curso", "registrado", "cancelando") or time.time() > fin:
                break
            time.sleep(3)
    print(json.dumps(r, ensure_ascii=False, indent=1))
    return 1 if r.get("error") else 0


if __name__ == "__main__":
    sys.exit(main())
