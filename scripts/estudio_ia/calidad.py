"""Comprobaciones estructurales mínimas de entregables (no juzgan el contenido; exigen que no falte lo esencial)."""
from __future__ import annotations
from . import politica


def _lleno(v) -> bool:
    return isinstance(v, str) and len(v.strip()) >= 8


def caso_precio(c: dict) -> dict:
    """Un caso de precio necesita datos observados separados de escenarios, una objeción comprobable y una condición de revisión."""
    faltas = []
    if not c.get("datos_observados"):
        faltas.append("datos_observados (con fuente)")
    if not c.get("escenarios"):
        faltas.append("escenarios (supuestos, no datos)")
    o = c.get("objecion") or {}
    if not (_lleno(o.get("texto")) and _lleno(o.get("como_comprobarla"))):
        faltas.append("objecion.texto y objecion.como_comprobarla")
    r = c.get("condicion_revision") or {}
    if not (_lleno(r.get("metrica")) and r.get("umbral") not in (None, "")):
        faltas.append("condicion_revision.metrica y .umbral (qué métrica habilita el siguiente precio)")
    for e in c.get("escenarios") or []:
        p, k = e.get("precio"), e.get("costo_unitario")
        if isinstance(p, (int, float)) and isinstance(k, (int, float)) and p:
            e["margen_pct"] = round((p - k) / p * 100, 2)          # recalculado con código
    return {"valido": not faltas, "faltas": faltas, "escenarios": c.get("escenarios") or []}


def mapa_proceso(m: dict) -> dict:
    """Un mapa necesita pasos con responsable, al menos una excepción con dueño, controles y KPI."""
    faltas = []
    pasos = m.get("pasos") or []
    if not pasos or any(not _lleno(p.get("responsable", "")) and not p.get("responsable") for p in pasos):
        faltas.append("pasos con responsable")
    exc = m.get("excepciones") or []
    if not exc or any(not (e.get("descripcion") and e.get("dueno")) for e in exc):
        faltas.append("al menos una excepción con descripción y dueño")
    if not m.get("controles"):
        faltas.append("controles")
    if not m.get("kpi"):
        faltas.append("kpi")
    return {"valido": not faltas, "faltas": faltas, "mermaid": mermaid(m) if pasos else None}


def _n(t: str) -> str:
    return str(t).replace('"', "'").replace("\n", " ")[:80]


def mermaid(m: dict) -> str:
    lin = ["flowchart TD"]
    pasos = m.get("pasos") or []
    for i, p in enumerate(pasos):
        forma = ('{{"%s"}}' if p.get("decision") else '["%s"]') % _n(f"{p.get('nombre', '')} · {p.get('responsable', '')}")
        lin.append(f"  P{i}{forma}")
        if i:
            lin.append(f"  P{i - 1} --> P{i}")
    for j, e in enumerate(m.get("excepciones") or []):
        en = e.get("en_paso", 0)
        en = en if isinstance(en, int) and 0 <= en < len(pasos) else 0
        lin.append(f'  E{j}(["Excepción: {_n(e.get("descripcion", ""))} · dueño: {_n(e.get("dueno", ""))}"])')
        lin.append(f"  P{en} -. excepción .-> E{j}")
    return "\n".join(lin)


def equilibrio_precio(precio_anterior: float, unidades_anteriores: float, precio_nuevo: float) -> dict:
    """Cálculo, no pronóstico: ventas enteras al precio nuevo que igualan o superan el ingreso anterior."""
    import math
    if min(precio_anterior, unidades_anteriores, precio_nuevo) <= 0:
        raise politica.Denegado("precios y unidades deben ser positivos")
    ingreso = round(precio_anterior * unidades_anteriores, 2)
    n = math.ceil(round(ingreso / precio_nuevo, 9))
    return {"calculo": {"ingreso_anterior": ingreso, "ventas_enteras_necesarias": n,
                        "ingreso_con_esas_ventas": round(n * precio_nuevo, 2),
                        "caida_de_unidades_tolerable_pct": round((unidades_anteriores - n) / unidades_anteriores * 100, 2)},
            "pronostico": None,
            "aviso": "Esto es aritmética. Cuántas unidades se venderán al precio nuevo es un pronóstico y no se puede "
                     "derivar de estos datos.",
            "datos_que_faltan": ["historial de ventas por periodo (una sola cifra no muestra tendencia)",
                                 "respuesta de la demanda a cambios de precio anteriores",
                                 "costo unitario (para pasar de ingreso a margen)",
                                 "precios de alternativas y periodo de comparación"]}
