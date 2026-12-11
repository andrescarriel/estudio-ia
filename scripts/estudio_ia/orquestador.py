"""Distribución de tareas con decisión verificable en código.

Orden de evaluación por subtarea: permiso -> tarea -> dificultad -> división -> elección -> cierre.
El modelo puede proponer subtareas; la ruta, el permiso y el gasto los decide este módulo.
Sin servidor persistente, un trabajo depende de la sesión que lo ejecuta: el estado queda reanudable en disco.
"""
from __future__ import annotations
import fcntl, json, os, re, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from . import politica, registro, gasto

MAX_TRABAJADORES = 2
MAX_SUBTAREAS = 40
_ID = re.compile(r"^[a-z0-9][a-z0-9_-]{0,30}$")

# Rutas por tipo, en orden de preferencia: código local, servidor propio, cuota gratuita externa, y al final Claude.
RUTAS = {
    "calculo": ["local"],
    "lote": ["local"],
    "extraer_texto": ["local"],
    "critica": ["nvidia_chat", "nvidia_ultra", "groq", "claude"],
    "razonamiento": ["nvidia_ultra", "nvidia_chat", "groq", "claude"],
    "vision": ["nvidia_chat", "cloudflare_ai", "claude"],
    "ocr": ["nvidia_parse", "claude"],
    "extraccion": ["nvidia_chat", "cloudflare_ai", "claude"],
    "video": ["wan_i2v", "wan"],
    "voz": ["elevenlabs"],
}
OPERACION = {"critica": "critica", "razonamiento": "razonar", "vision": "vision", "ocr": "ocr_pagina",
             "extraccion": "extraer", "video": "clip", "voz": "locucion"}
FAMILIA = {"nvidia_chat": "nvidia", "nvidia_ultra": "nvidia", "nvidia_parse": "nvidia", "groq": "groq",
           "cloudflare_ai": "cloudflare", "wan": "huggingface", "wan_i2v": "huggingface", "elevenlabs": "elevenlabs"}
# Capacidad DEMOSTRADA en vivo con datos sintéticos (fecha de la prueba). Lo que no está aquí no se usa para tareas complejas.
DEMOSTRADA = {
    ("nvidia_chat", "critica"): "2026-12-10", ("nvidia_chat", "vision"): "2026-12-11",
    ("nvidia_chat", "razonamiento"): "2026-12-11", ("nvidia_ultra", "razonamiento"): "2026-12-11",
    ("nvidia_parse", "ocr"): "2026-12-10", ("wan_i2v", "video"): "2026-12-11", ("elevenlabs", "voz"): "2026-12-11",
}
REQUIERE_APROBACION = {"video": "consume cuota de GPU y exige revisar el plano de prueba",
                       "voz": "consume créditos de voz: requiere permiso expreso del usuario para la pieza"}
_lock = threading.Lock()


def _dir(raiz=None) -> Path:
    d = politica.dir_estado(raiz) / "orquesta"
    d.mkdir(parents=True, exist_ok=True)
    return d


# ---------------- 1 a 5: decidir ----------------
def _normalizar(pedido: dict, pol: dict) -> dict:
    if not isinstance(pedido, dict) or not isinstance(pedido.get("subtareas"), list) or not pedido["subtareas"]:
        raise politica.Denegado("el pedido necesita 'finalidad' y una lista 'subtareas'")
    if not str(pedido.get("finalidad", "")).strip():
        raise politica.Denegado("falta la finalidad del pedido")
    if len(pedido["subtareas"]) > MAX_SUBTAREAS:
        raise politica.Denegado(f"máximo {MAX_SUBTAREAS} subtareas por pedido")
    clas = pedido.get("clasificacion") or pol["clasificacion_por_defecto"]
    if clas not in politica.CLASIFICACIONES:
        clas = "interno"                         # sensibilidad desconocida: la información se queda en el origen
    ids, subs = set(), []
    for n, s in enumerate(pedido["subtareas"]):
        if not isinstance(s, dict) or s.get("tipo") not in RUTAS:
            raise politica.Denegado(f"subtarea {n + 1}: tipo desconocido. Tipos: {', '.join(sorted(RUTAS))}")
        sid = str(s.get("id") or f"s{n + 1}")
        if not _ID.match(sid) or sid in ids:
            raise politica.Denegado(f"identificador de subtarea inválido o repetido: {sid}")
        ids.add(sid)
        dif = s.get("dificultad", "sencilla")
        if dif not in ("sencilla", "compleja"):
            raise politica.Denegado(f"{sid}: dificultad debe ser 'sencilla' o 'compleja'")
        if not str(s.get("criterio", "")).strip():
            raise politica.Denegado(f"{sid}: falta el criterio de aceptación de la subtarea")
        cs = s.get("clasificacion") or clas
        if cs not in politica.CLASIFICACIONES:
            cs = "interno"
        orden_c = politica.CLASIFICACIONES             # de menos a más reservado: una subtarea solo puede endurecer
        cs = max(cs, clas, key=orden_c.index)
        subs.append({**s, "id": sid, "dificultad": dif, "clasificacion": cs,
                     "depende_de": [str(d) for d in s.get("depende_de", [])]})
    for s in subs:                               # dependencias existentes y sin ciclos
        for d in s["depende_de"]:
            if d not in ids:
                raise politica.Denegado(f"{s['id']}: depende de una subtarea inexistente ({d})")
    orden, vistos, pila = [], set(), set()

    def visitar(sid):
        if sid in vistos:
            return
        if sid in pila:
            raise politica.Denegado("las subtareas forman un ciclo de dependencias; no se ejecuta")
        pila.add(sid)
        for d in next(x for x in subs if x["id"] == sid)["depende_de"]:
            visitar(d)
        pila.discard(sid); vistos.add(sid); orden.append(sid)
    for s in subs:
        visitar(s["id"])
    return {"finalidad": str(pedido["finalidad"])[:300], "clasificacion": clas,
            "decision_critica": bool(pedido.get("decision_critica")), "cliente_id": pedido.get("cliente_id"),
            "subtareas": sorted(subs, key=lambda s: orden.index(s["id"]))}


def _elegir(s: dict, pol: dict, raiz) -> dict:
    """Descarta rutas sin permiso o sin calidad mínima; entre las restantes, la primera por orden de costo incremental."""
    descartadas, pausas = [], registro.leer_pausas(raiz)
    for ruta in RUTAS[s["tipo"]]:
        if ruta == "local":
            return {"ruta": "local", "modo": "codigo", "motivo": "trabajo mecánico: se resuelve con código, sin modelo ni salida de datos",
                    "descartadas": descartadas}
        if ruta == "claude":
            return {"ruta": "claude", "modo": "sesion",
                    "motivo": "ninguna ruta externa cumple permiso y calidad mínima: lo resuelve Claude en la sesión, donde ya están los datos",
                    "descartadas": descartadas}
        d = politica.DESTINOS[ruta]
        try:
            gasto.exigir_ruta_gratuita(d["costo"], pol)
            aut = politica.autorizar(destino=ruta, operacion=OPERACION[s["tipo"]], clasificacion=s["clasificacion"],
                                     timeout_s=180, raiz=raiz)
        except politica.Denegado as e:
            descartadas.append({"ruta": ruta, "etapa": "permiso", "motivo": str(e)[:200]})
            continue
        p = pausas.get(ruta) or pausas.get(FAMILIA.get(ruta, ruta))
        if p and (p.get("hasta") is None or time.time() < float(p["hasta"])):
            descartadas.append({"ruta": ruta, "etapa": "cuota", "motivo": f"en pausa: {p.get('motivo', '')[:100]}",
                                "reanudar_despues": p.get("hasta")})
            continue
        prueba = DEMOSTRADA.get((ruta, s["tipo"]))
        if s["dificultad"] == "compleja" and not prueba:
            descartadas.append({"ruta": ruta, "etapa": "calidad", "motivo": "capacidad no demostrada para una tarea compleja"})
            continue
        return {"ruta": ruta, "modo": aut["modo"], "modelo": aut["modelo"], "descartadas": descartadas,
                "motivo": (f"permitida para datos '{s['clasificacion']}', costo incremental US$0 (cuota del proveedor)"
                           + (f", capacidad verificada el {prueba}" if prueba else ", capacidad sin medir: solo tarea sencilla"))}
    return {"ruta": None, "modo": None, "motivo": "ninguna ruta autorizada para esta subtarea", "descartadas": descartadas}


def planificar(pedido: dict, raiz=None) -> dict:
    """Devuelve el plan SIN ejecutar ni enviar nada."""
    pol = politica.cargar(raiz)
    n = _normalizar(pedido, pol)
    plan = []
    for s in n["subtareas"]:
        e = _elegir(s, pol, raiz)
        paso = {"id": s["id"], "tipo": s["tipo"], "dificultad": s["dificultad"], "clasificacion": s["clasificacion"],
                "criterio": s["criterio"], "depende_de": s["depende_de"], **e}
        if s["tipo"] in REQUIERE_APROBACION:
            paso["requiere_aprobacion"] = REQUIERE_APROBACION[s["tipo"]]
        plan.append(paso)
    externas = [p for p in plan if p["ruta"] not in ("local", "claude", None)]
    return {"proyecto": pol["proyecto"], "finalidad": n["finalidad"], "clasificacion": n["clasificacion"],
            "modo_gasto": gasto.modo(pol), "gasto_incremental_maximo_usd": 0.0,
            "decision_critica": n["decision_critica"], "plan": plan,
            "resumen": {"con_codigo": sum(p["ruta"] == "local" for p in plan), "externas": len(externas),
                        "para_claude": sum(p["ruta"] == "claude" for p in plan),
                        "sin_ruta": sum(p["ruta"] is None for p in plan),
                        "salidas_de_datos": sorted({p["ruta"] for p in externas})},
            "revision_independiente": ("obligatoria: quien produjo el análisis no lo aprueba; queda pendiente de otra ruta o de una persona"
                                       if n["decision_critica"] else "no exigida por el pedido"),
            "continuidad": "sin servidor persistente, la ejecución depende de esta sesión; el estado queda reanudable en disco",
            "ejecutado": False, "_normalizado": n}


# ---------------- ejecutar ----------------
def _txt(v, externo: bool, raiz) -> str:
    if isinstance(v, str) and v.startswith("@"):
        from . import documentos
        p = documentos.exigir_apto_externo(v[1:], raiz) if externo else documentos.ruta_segura(v[1:], raiz)
        return p.read_text(encoding="utf-8", errors="replace")
    return "" if v is None else str(v)


def _ejecutar_uno(s: dict, ruta: str, raiz) -> dict:
    t, c = s["tipo"], s["clasificacion"]
    if ruta == "local":
        if t == "calculo":
            from . import documentos, calidad
            d = s.get("datos") or {}
            if s.get("operacion") == "equilibrio":
                return calidad.equilibrio_precio(float(d["precio_anterior"]), float(d["unidades_anteriores"]), float(d["precio_nuevo"]))
            return documentos.recalcular(float(d["unidades"]), float(d["precio"]), d.get("declarado"))
        if t == "lote":
            from . import lote
            a = lote.analizar(s["carpeta"], raiz)
            return {**a, "reparto": lote.reparto(a, MAX_TRABAJADORES)}
        from . import documentos
        d = documentos.extraer(s["archivo"], raiz)
        txt = documentos.texto_plano(d)
        return {"archivo": s["archivo"], "caracteres": len(txt), "sha256": registro.sha256(txt)[:16],
                "inspeccion": politica.inspeccionar(txt),
                "aviso": "se devuelve una referencia, no el texto: léelo desde el archivo con 'doc extraer'"}
    if t == "critica" and ruta == "nvidia_chat":
        from . import nemotron
        return nemotron.criticar(problema=_txt(s.get("problema"), True, raiz), restricciones=_txt(s.get("restricciones"), True, raiz),
                                 evidencia=_txt(s.get("evidencia"), True, raiz), clasificacion=c, raiz=raiz)
    if t == "ocr":
        from . import nemotron
        return nemotron.ocr_pagina(imagen=s["imagen"], clasificacion=c, raiz=raiz)
    from . import modelos
    if t == "critica":
        return modelos.consultar(destino=ruta, operacion="critica", clasificacion=c, raiz=raiz,
                                 instruccion="Da la objeción más sólida a esta propuesta, el supuesto más frágil y la evidencia que la refutaría. "
                                             "JSON con claves objecion_mas_solida, supuesto_fragil, evidencia_que_refutaria.",
                                 material="\n".join(_txt(s.get(k), True, raiz) for k in ("problema", "restricciones", "evidencia")))
    if t in ("razonamiento", "extraccion"):
        return modelos.consultar(destino=ruta, operacion=OPERACION[t], clasificacion=c, raiz=raiz,
                                 instruccion=_txt(s.get("instruccion"), True, raiz), material=_txt(s.get("material"), True, raiz),
                                 json_esperado=bool(s.get("json", True)), max_tokens=int(s.get("max_tokens") or 1500))
    if t == "vision":
        return modelos.consultar(destino=ruta, operacion="vision", clasificacion=c, raiz=raiz, imagen=s["imagen"],
                                 instruccion=_txt(s.get("instruccion"), True, raiz))
    raise politica.Denegado(f"sin ejecutor para {t} en {ruta}")


def _id_trabajo(proyecto: str, cliente_id: str) -> str:
    return registro.sha256(f"{proyecto}\n{cliente_id}")[:16]


def _leer(tid: str, raiz=None) -> dict:
    if not re.fullmatch(r"[a-f0-9]{16}", tid or ""):
        raise politica.Denegado("identificador de trabajo inválido")
    f = _dir(raiz) / tid / "estado.json"
    if not f.is_file():
        raise politica.Denegado("trabajo inexistente en este proyecto")
    e = json.loads(f.read_text(encoding="utf-8"))
    if e.get("proyecto") != politica.cargar(raiz)["proyecto"]:
        raise politica.Denegado("lectura cruzada de proyectos denegada")
    return e


def _guardar(e: dict, raiz=None) -> None:
    e["actualizado"] = registro.ahora()
    f = _dir(raiz) / e["id"] / "estado.json"
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_name(f"estado.{os.getpid()}.{threading.get_ident()}.tmp")
    tmp.write_text(json.dumps(e, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    tmp.replace(f)


class _Cerrojo:
    """Un solo ejecutor por trabajo, también entre procesos. Quien no lo obtiene no ejecuta nada."""
    def __init__(self, d: Path):
        d.mkdir(parents=True, exist_ok=True)
        self.f = open(d / "cerrojo", "w")

    def tomar(self) -> bool:
        try:
            fcntl.flock(self.f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return True
        except OSError:
            self.f.close()
            return False

    def soltar(self) -> None:
        try:
            fcntl.flock(self.f, fcntl.LOCK_UN)
        finally:
            self.f.close()


def enviar(pedido: dict, raiz=None) -> dict:
    """Crea (o recupera, si el mismo cliente_id ya existe) el trabajo y ejecuta lo pendiente con hasta 2 trabajadores."""
    p = planificar(pedido, raiz)
    n = p.pop("_normalizado")
    huella = registro.sha256(json.dumps(n, sort_keys=True, ensure_ascii=False))
    cid = str(n["cliente_id"] or huella[:24])
    tid = _id_trabajo(p["proyecto"], cid)
    d = _dir(raiz) / tid
    cerrojo = _Cerrojo(d)
    if not cerrojo.tomar():                      # otra ejecución del mismo trabajo sigue viva: no se duplica nada
        return {**consultar(tid, raiz), "aviso_envio": "ya hay una ejecución de este trabajo en marcha; no se inició otra"}
    try:
        return _enviar(p, n, huella, cid, tid, d, raiz)
    finally:
        cerrojo.soltar()


REINTENTABLES = ("pendiente", "en_curso", "bloqueado", "fallido", "simulado", "en_espera")


def _enviar(p: dict, n: dict, huella: str, cid: str, tid: str, d: Path, raiz) -> dict:
    with _lock:
        if (d / "estado.json").is_file():
            e = _leer(tid, raiz)
            if e.get("pedido_sha") != huella[:16]:
                raise politica.Denegado("ese cliente_id ya se usó con otro pedido; usa un cliente_id nuevo")
            if e["cancelado"]:
                return consultar(tid, raiz)
            e["reenvios"] = e.get("reenvios", 0) + 1
            plan = {x["id"]: x for x in p["plan"]}
            for sid, st in e["subtareas"].items():
                # Con el cerrojo tomado, un 'en_curso' es resto de una sesión muerta. Lo no terminado se vuelve a decidir
                # con la política y las pausas de AHORA; lo hecho no se repite; lo que espera cuota respeta su fecha.
                if st["estado"] == "en_espera" and st.get("reanudar_despues") and time.time() < float(st["reanudar_despues"]):
                    continue
                # Una pieza que pasó a la sesión por un fallo del proveedor (no por política) se reintenta una vez
                # por cada reenvío explícito; dentro de un mismo envío nunca se repite la ruta.
                if st["estado"] in REINTENTABLES or (st["estado"] == "para_claude" and st.get("error")):
                    x = plan[sid]
                    st.update(estado="pendiente", ruta=x["ruta"], modo=x["modo"], motivo=x["motivo"], descartadas=x["descartadas"],
                              error=None, detalle=None)
        else:
            (d / "pedido.json").write_text(json.dumps(n, ensure_ascii=False), encoding="utf-8")   # queda local, fuera de Git
            e = {"id": tid, "proyecto": p["proyecto"], "cliente_id_sha": registro.sha256(cid)[:12], "creado": registro.ahora(),
                 "pedido_sha": huella[:16], "decision_critica": n["decision_critica"],
                 "estado": "en_curso", "reenvios": 0, "cancelado": False,
                 "subtareas": {x["id"]: {"tipo": x["tipo"], "estado": "pendiente", "ruta": x["ruta"], "modo": x["modo"],
                                         "motivo": x["motivo"], "descartadas": x["descartadas"], "depende_de": x["depende_de"],
                                         "criterio_sha": registro.sha256(x["criterio"])[:12]} for x in p["plan"]}}
        _guardar(e, raiz)
    subs = {s["id"]: s for s in n["subtareas"]}

    def correr(sid: str) -> None:
        with _lock:
            e2 = _leer(tid, raiz)
            st = e2["subtareas"][sid]
            if st["estado"] != "pendiente":                       # solo se toma lo pendiente: nunca dos veces
                return
            if e2["cancelado"]:
                st["estado"] = "cancelado"
            elif any(e2["subtareas"][x]["estado"] != "hecho" for x in st["depende_de"]):
                st.update(estado="bloqueado", detalle="una subtarea de la que depende no terminó")
            elif subs[sid]["tipo"] in REQUIERE_APROBACION:
                st.update(estado="requiere_aprobacion", detalle=REQUIERE_APROBACION[subs[sid]["tipo"]])
            elif st["ruta"] is None:
                st.update(estado="bloqueado", detalle="ninguna ruta autorizada")
            elif st["ruta"] == "claude":
                st.update(estado="para_claude", detalle="resuélvelo en la sesión y registra el resultado; no se envió nada")
            else:
                st["estado"] = "en_curso"
            _guardar(e2, raiz)
            if st["estado"] != "en_curso":
                return
            ruta = st["ruta"]
        t0, s = time.time(), subs[sid]
        try:
            r = _ejecutar_uno(s, ruta, raiz)
            err = r.get("error") if isinstance(r, dict) else None
            est = "simulado" if isinstance(r, dict) and (r.get("simulada") or r.get("simulado")) else ("hecho" if not err else "fallido")
        except politica.Denegado as ex:
            r, err, est = {"denegado": True, "motivo": str(ex)}, "denegado", "bloqueado"
        except Exception as ex:                                   # un fallo de una pieza no tumba el trabajo
            r, err, est = {"error": type(ex).__name__, "detalle": str(ex)[:200]}, type(ex).__name__, "fallido"
        if est == "hecho" and isinstance(r, dict) and r.get("json_valido") is False:
            err = "json_invalido"                                 # pidió JSON y llegó prosa: no cuenta como hecho
        if err in ("cuota", "retirada", "proveedor_caido", "timeout", "respuesta_vacia", "json_invalido", "truncada"):
            # no se repite la misma ruta ni se salta a un proveedor con otras reglas: espera o pasa a la sesión
            est = "en_espera" if err == "cuota" else "para_claude"
        cuerpo = json.dumps(r, ensure_ascii=False, indent=1, default=str)
        (d / f"{sid}.json").write_text(cuerpo, encoding="utf-8")
        with _lock:
            e2 = _leer(tid, raiz)
            if e2["cancelado"] and est in ("hecho", "simulado"):
                est = "cancelado_tras_terminar"                   # la operación ya iniciada no se pudo detener
            e2["subtareas"][sid].update(
                estado=est, duracion_s=round(time.time() - t0, 2), error=err, resultado=f"{sid}.json",
                resultado_sha=registro.sha256(cuerpo)[:16], bitacora_id=(r or {}).get("id") if isinstance(r, dict) else None,
                modelo_pedido=(r or {}).get("modelo_pedido"), modelo_devuelto=(r or {}).get("modelo_devuelto") or (r or {}).get("modelo"),
                reanudar_despues=(r or {}).get("reanudar_despues") if isinstance(r, dict) else None)
            _guardar(e2, raiz)

    pendientes = [sid for sid in subs if e["subtareas"][sid]["estado"] == "pendiente"]
    while pendientes:                                              # por oleadas, respetando dependencias
        listos = [sid for sid in pendientes if all(_leer(tid, raiz)["subtareas"][x]["estado"] not in ("pendiente", "en_curso")
                                                   for x in subs[sid]["depende_de"])]
        if not listos:
            break
        with ThreadPoolExecutor(max_workers=MAX_TRABAJADORES) as ex:
            list(ex.map(correr, listos))
        pendientes = [x for x in pendientes if x not in listos]
    return consultar(tid, raiz)


def registrar_resultado(tid: str, sid: str, archivo: str, raiz=None) -> dict:
    """Claude deja el resultado de una subtarea 'para_claude'. Queda como hecho por la sesión, NO como revisado."""
    from . import documentos
    f = documentos.ruta_segura(archivo, raiz)
    with _lock:
        e = _leer(tid, raiz)
        st = e["subtareas"].get(sid)
        if not st or st["estado"] != "para_claude":
            raise politica.Denegado("solo se registra el resultado de una subtarea que quedó para Claude")
        cuerpo = f.read_text(encoding="utf-8", errors="replace")
        (_dir(raiz) / tid / f"{sid}.json").write_text(json.dumps({"hecho_por": "claude_en_sesion", "texto": cuerpo}, ensure_ascii=False), encoding="utf-8")
        st.update(estado="hecho", ruta="claude", resultado=f"{sid}.json", resultado_sha=registro.sha256(cuerpo)[:16])
        _guardar(e, raiz)
    return consultar(tid, raiz)


def cancelar(tid: str, raiz=None) -> dict:
    with _lock:
        e = _leer(tid, raiz)
        en_curso = [k for k, v in e["subtareas"].items() if v["estado"] == "en_curso"]
        e["cancelado"] = True
        for v in e["subtareas"].values():
            if v["estado"] in ("pendiente", "bloqueado", "en_espera", "para_claude", "requiere_aprobacion"):
                v["estado"] = "cancelado"
        _guardar(e, raiz)
    return {**consultar(tid, raiz), "aviso": ("no se inician pasos nuevos" + (
        f"; ya estaban en marcha y no se pueden detener: {', '.join(en_curso)}" if en_curso else ""))}


# ---------------- 6: cierre ----------------
def consultar(tid: str, raiz=None, detalle: bool = False) -> dict:
    with _lock:
        e = _leer(tid, raiz)
        return _resumen(e, raiz, detalle)          # solo lectura: el estado global se calcula, no se reescribe


def _resumen(e: dict, raiz, detalle: bool) -> dict:
    tid = e["id"]
    sub = e["subtareas"]
    cuenta = {}
    for v in sub.values():
        cuenta[v["estado"]] = cuenta.get(v["estado"], 0) + 1
    hechos = [k for k, v in sub.items() if v["estado"] == "hecho"]
    faltan = [{"id": k, "estado": v["estado"], "detalle": v.get("detalle") or v.get("error"),
               "reanudar_despues": v.get("reanudar_despues")} for k, v in sub.items() if v["estado"] != "hecho"]
    estado = ("cancelado" if e["cancelado"] else "completo" if not faltan else
              "en_curso" if any(v["estado"] in ("pendiente", "en_curso") for v in sub.values()) else "parcial")
    avisos = []
    if any(v["estado"] == "simulado" for v in sub.values()):
        avisos.append("hay subtareas SIMULADAS: no cuentan como resultado real")
    if any(v.get("modelo_devuelto") and v.get("modelo_pedido") and v["modelo_devuelto"] != v["modelo_pedido"] for v in sub.values()):
        avisos.append("algún proveedor devolvió un identificador de modelo distinto del pedido (ver evidencia)")
    if faltan:
        avisos.append("la cobertura no es completa: no se puede concluir sobre las piezas que faltan")
    base = _dir(raiz) / tid
    r = {"trabajo": tid, "proyecto": e["proyecto"], "estado": estado, "cobertura": {"hechas": len(hechos), "total": len(sub), "por_estado": cuenta},
         "faltantes": faltan, "avisos": avisos,
         "evidencia": [{"id": k, "tipo": v["tipo"], "ruta": v["ruta"], "modo": v["modo"], "resultado": str((base / v["resultado"]).relative_to(base.parents[2])) if v.get("resultado") else None,
                        "sha": v.get("resultado_sha"), "modelo_pedido": v.get("modelo_pedido"), "modelo_devuelto": v.get("modelo_devuelto"),
                        "bitacora_id": v.get("bitacora_id"), "duracion_s": v.get("duracion_s")} for k, v in sub.items() if v.get("resultado")],
         "gasto": {"incremental_usd": 0.0, "nota": "impuesto en código; el uso externo fue cuota gratuita del proveedor"},
         "revision": ("PENDIENTE de revisión independiente: este trabajo no se declara revisado ni aprobado"
                      if e["decision_critica"] else "sin revisión independiente exigida; Claude contrasta antes de entregar"),
         "continuidad": "depende de la sesión; reenviar el mismo pedido retoma lo no terminado sin repetir lo hecho"}
    if detalle:
        r["recorrido"] = {k: {x: v.get(x) for x in ("tipo", "estado", "ruta", "modo", "motivo", "descartadas", "error", "depende_de")}
                          for k, v in sub.items()}
    return r


def listar(raiz=None) -> list[dict]:
    pol = politica.cargar(raiz)
    out = []
    for f in sorted(_dir(raiz).glob("*/estado.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e.get("proyecto") == pol["proyecto"]:
            out.append({"trabajo": e["id"], "estado": _resumen(e, raiz, False)["estado"], "creado": e["creado"],
                        "subtareas": len(e["subtareas"])})
    return out


def consumo(raiz=None) -> dict:
    """Uso por proveedor según la bitácora. Distingue uso incluido, cuota del proveedor, gasto incremental y estimaciones."""
    pol = politica.cargar(raiz)
    prov = {}
    for f in registro.leer(raiz):
        if f.get("proyecto") != pol["proyecto"]:
            continue
        p = prov.setdefault(f.get("proveedor") or "?", {"llamadas_reales": 0, "simulaciones": 0, "errores": 0, "tokens": 0,
                                                         "caracteres_voz": 0, "video_s": 0.0, "segundos": 0.0})
        if f.get("simulada"):
            p["simulaciones"] += 1
            continue
        p["llamadas_reales"] += 1
        if f.get("estado") not in ("ok", "completo") and not str(f.get("estado", "")).startswith("reanudado"):
            p["errores"] += 1
        u = f.get("uso") or {}
        p["tokens"] += int(u.get("total_tokens") or 0)
        p["caracteres_voz"] += int(u.get("caracteres") or 0) if f.get("operacion") == "locucion" and f.get("estado") == "ok" else 0
        p["video_s"] += float(u.get("video_s") or 0)
        p["segundos"] = round(p["segundos"] + float(f.get("duracion_s") or 0), 1)
    return {"proyecto": pol["proyecto"], "modo_gasto": gasto.modo(pol),
            "uso_incluido_claude": "no medible desde el plugin: la coordinación y la lectura de resultados consumen tu plan; míralo en el panel de uso de Claude",
            "cuota_de_proveedores": prov,
            "gasto_incremental_usd": 0.0, "gasto_incremental_nota": "medido: ninguna ruta de pago puede ejecutarse (tope fijo en código)",
            "costo_estimado": None, "reservas_en_libro": len(gasto.libro(raiz)),
            "pausas": registro.leer_pausas(raiz)}
