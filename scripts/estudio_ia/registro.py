"""Bitácora mínima de llamadas y estado de cuotas. Nunca guarda cuerpos, claves ni URLs firmadas."""
from __future__ import annotations
import json, time, uuid, hashlib
from datetime import datetime, timezone
from pathlib import Path
from . import politica

CAMPOS = ("id", "fecha", "proyecto", "proveedor", "modelo", "operacion", "estado", "simulada",
          "duracion_s", "uso", "costo", "version_resultado", "http", "reanudar_despues", "nota")


def nuevo_id() -> str:
    return uuid.uuid4().hex


def ahora() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha256(b: bytes | str) -> str:
    return hashlib.sha256(b.encode() if isinstance(b, str) else b).hexdigest()


def _dir(raiz=None) -> Path:
    d = politica.dir_estado(raiz) / "registro"
    d.mkdir(parents=True, exist_ok=True)
    return d


def anotar(raiz=None, **kw) -> dict:
    fila = {k: kw.get(k) for k in CAMPOS}
    fila["id"] = fila["id"] or nuevo_id()
    fila["fecha"] = fila["fecha"] or ahora()
    fila["simulada"] = bool(fila["simulada"])
    with open(_dir(raiz) / "llamadas.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps(fila, ensure_ascii=False, sort_keys=True) + "\n")
    return fila


def leer(raiz=None) -> list[dict]:
    f = _dir(raiz) / "llamadas.jsonl"
    if not f.exists():
        return []
    return [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]


# --- Pausas por cuota: evita reintentos y gasto cuando un proveedor dice "agotado" ---
def _pausas(raiz=None) -> Path:
    return _dir(raiz) / "pausas.json"


def pausar(proveedor: str, hasta_epoch: float | None, motivo: str, raiz=None) -> None:
    p = leer_pausas(raiz)
    p[proveedor] = {"hasta": hasta_epoch, "motivo": motivo[:200], "desde": ahora()}
    _pausas(raiz).write_text(json.dumps(p, indent=1, sort_keys=True), encoding="utf-8")


def leer_pausas(raiz=None) -> dict:
    f = _pausas(raiz)
    try:
        return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    except Exception:
        return {}


def exigir_sin_pausa(proveedor: str, raiz=None) -> None:
    p = leer_pausas(raiz).get(proveedor)
    if not p:
        return
    hasta = p.get("hasta")
    if hasta is None:
        raise politica.Denegado(f"{proveedor} en pausa por cuota agotada sin fecha de reanudación indicada "
                                f"({p.get('motivo')}). Revisa la cuota y ejecuta 'pausa quitar'.")
    if time.time() < float(hasta):
        cuando = datetime.fromtimestamp(float(hasta), timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        raise politica.Denegado(f"{proveedor} en pausa por cuota hasta {cuando}. No se reintenta antes.")
    quitar_pausa(proveedor, raiz)


def quitar_pausa(proveedor: str, raiz=None) -> None:
    p = leer_pausas(raiz)
    if p.pop(proveedor, None) is not None:
        _pausas(raiz).write_text(json.dumps(p, indent=1, sort_keys=True), encoding="utf-8")
