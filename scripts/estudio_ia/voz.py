"""Adaptador de ElevenLabs. Consultar cuota no consume créditos; la locución exige permiso expreso."""
from __future__ import annotations
import base64, json, uuid
from pathlib import Path
from . import politica, registro, red as http


def _get(ruta: str, op: str, raiz, proyecto=None) -> tuple[dict, dict | None]:
    aut = politica.autorizar(destino="elevenlabs", operacion=op, clasificacion="publico", timeout_s=30,
                             proyecto_esperado=proyecto, raiz=raiz)
    if aut["modo"] == "simulacion":
        return aut, None
    r = http.solicitar("GET", f"https://{aut['host']}{ruta}", host_permitido=aut["host"], timeout=30)
    return aut, r.json()


def cuota(raiz=None, proyecto=None) -> dict:
    try:
        aut, d = _get("/v1/user/subscription", "cuota", raiz, proyecto)
    except http.ErrorHTTP as e:
        return {"error": e.clase, "http": e.estado, "detalle": e.detalle}
    if d is None:
        return {"simulada": True, "aviso": "SIMULACIÓN: no se consultó ElevenLabs."}
    usados, limite = d.get("character_count"), d.get("character_limit")
    return {"simulada": False, "plan": d.get("tier"), "estado": d.get("status"), "caracteres_usados": usados,
            "caracteres_limite": limite,
            "caracteres_disponibles": (limite - usados) if isinstance(usados, int) and isinstance(limite, int) else None,
            "reinicio_unix": d.get("next_character_count_reset_unix"),
            "sobreconsumo_activo": bool(d.get("can_extend_character_limit")) and
                                   bool(d.get("allowed_to_extend_character_limit")),
            "max_extension": d.get("max_character_limit_extension")}


def voces(raiz=None, proyecto=None) -> dict:
    try:
        aut, d = _get("/v2/voices?page_size=100", "voces", raiz, proyecto)
    except http.ErrorHTTP as e:
        return {"error": e.clase, "http": e.estado, "detalle": e.detalle}
    if d is None:
        return {"simulada": True}
    return {"simulada": False, "voces": [{"voice_id": v.get("voice_id"), "nombre": v.get("name"),
                                         "categoria": v.get("category")} for v in d.get("voices", [])]}


def _t(s: float) -> str:
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def srt_desde_alineacion(al: dict, max_car: int = 42, max_s: float = 5.0) -> str:
    """Convierte la alineación por carácter en subtítulos SRT."""
    cs, ini, fin = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    palabras, act, a0 = [], "", None
    for c, a, b in zip(cs, ini, fin):
        if c.isspace():
            if act:
                palabras.append((act, a0, ult)); act, a0 = "", None
            continue
        if a0 is None:
            a0 = a
        act += c; ult = b
    if act:
        palabras.append((act, a0, ult))
    bloques, linea, l0, l1 = [], "", None, None
    for w, a, b in palabras:
        if linea and (len(linea) + 1 + len(w) > max_car or b - l0 > max_s):
            bloques.append((linea, l0, l1)); linea, l0 = "", None
        if l0 is None:
            l0 = a
        linea = (linea + " " + w).strip(); l1 = b
        if w[-1] in ".!?…":
            bloques.append((linea, l0, l1)); linea, l0 = "", None
    if linea:
        bloques.append((linea, l0, l1))
    return "".join(f"{i}\n{_t(a)} --> {_t(b)}\n{t}\n\n" for i, (t, a, b) in enumerate(bloques, 1))


MODELOS = {"eleven_multilingual_v2", "eleven_v3", "eleven_turbo_v2_5", "eleven_flash_v2_5"}


def locucion(*, texto: str, salida: str, permiso_usuario: bool, modelo: str | None = None,
             voz: str | None = None, timeout_s: float = 120, proyecto: str | None = None, raiz=None) -> dict:
    aut = politica.autorizar(destino="elevenlabs", operacion="locucion", clasificacion="publico", timeout_s=timeout_s,
                             proyecto_esperado=proyecto, raiz=raiz)
    cfg = aut["politica"].get("voz", {})
    vid = str(cfg.get("voice_id", ""))
    if voz:  # alias del catálogo de voces autorizadas del proyecto; nunca un identificador libre
        ent = (cfg.get("voces") or {}).get(voz)
        if not isinstance(ent, dict):
            raise politica.Denegado(f"la voz «{voz}» no está en el catálogo autorizado del proyecto")
        vid = str(ent.get("voice_id", ""))
        modelo = modelo or ent.get("modelo")
    modelo = modelo or "eleven_multilingual_v2"
    if modelo not in MODELOS:
        raise politica.Denegado(f"modelo de voz no admitido: {modelo}")
    if not permiso_usuario:
        raise politica.Denegado("la locución consume créditos de voz: requiere permiso expreso del usuario para esta pieza")
    if not vid.isalnum() or not cfg.get("derechos_confirmados"):
        raise politica.Denegado("falta voz autorizada con derechos confirmados en la política del proyecto")
    tope = int(cfg.get("max_caracteres_por_llamada") or 0)
    if not texto.strip() or len(texto) > tope:
        raise politica.Denegado(f"texto de {len(texto)} caracteres supera el tope por llamada del proyecto ({tope})")
    politica.exigir_contenido_apto(texto, "publico")
    from . import documentos
    out = documentos.salida_segura(salida, raiz)
    rid = uuid.uuid4().hex
    base = dict(id=rid, proyecto=aut["proyecto"], proveedor="elevenlabs", modelo=modelo, operacion="locucion",
                costo=aut["costo"], uso={"caracteres": len(texto)})
    if aut["modo"] == "simulacion":
        registro.anotar(raiz, **base, estado="simulada", simulada=True)
        return {"simulada": True, "id": rid, "aviso": "SIMULACIÓN: no se generó voz ni se consumieron créditos.",
                "caracteres": len(texto)}
    registro.exigir_sin_pausa("elevenlabs", raiz)
    q = cuota(raiz, proyecto)
    disp = q.get("caracteres_disponibles")
    if q.get("error") or disp is None or disp < len(texto) or q.get("sobreconsumo_activo"):
        raise politica.Denegado("cuota de voz no verificable, insuficiente o con sobreconsumo activo; "
                                "se entrega guion y montaje sin locución")
    try:
        r = http.solicitar("POST", f"https://{aut['host']}/v1/text-to-speech/{vid}/with-timestamps",
                           host_permitido=aut["host"], cabeceras={"Content-Type": "application/json"},
                           cuerpo=json.dumps({"text": texto, "model_id": modelo}).encode(), timeout=timeout_s, rid=rid)
    except http.ErrorHTTP as e:
        if e.clase == "cuota":
            registro.pausar("elevenlabs", e.reintentar_en, e.detalle, raiz)
        registro.anotar(raiz, **base, estado=e.clase, http=e.estado)
        return {"simulada": False, "id": rid, "error": e.clase, "http": e.estado, "detalle": e.detalle,
                "aviso": "no se reintenta automáticamente"}
    # el crédito ya se consumió: se anota ANTES de procesar la respuesta
    registro.anotar(raiz, **base, estado="ok", http=r.estado, duracion_s=round(r.duracion, 2),
                    version_resultado=registro.sha256(r.cuerpo)[:16])
    try:
        d = r.json()
        audio = base64.b64decode(d["audio_base64"])
    except Exception:
        return {"simulada": False, "id": rid, "error": "respuesta_invalida", "aviso": "créditos consumidos; no se reintenta"}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(audio)
    al = d.get("alignment") or d.get("normalized_alignment")
    srt = None
    if al:
        out.with_suffix(".alineacion.json").write_text(json.dumps(al), encoding="utf-8")
        out.with_suffix(".srt").write_text(srt_desde_alineacion(al), encoding="utf-8")
        srt = str(out.with_suffix(".srt"))
    return {"simulada": False, "id": rid, "audio": str(out), "srt": srt, "caracteres": len(texto),
            "sha256": registro.sha256(audio), "aviso": None if al else "sin marcas de tiempo: no hay SRT"}
