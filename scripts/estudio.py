#!/usr/bin/env python3
"""CLI de estudio-ia. Toda salida es JSON. Código de salida 3 = denegado por política (no se envió nada)."""
from __future__ import annotations
import argparse, json, os, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from estudio_ia import politica, registro, VERSION  # noqa: E402


def _txt(v: str | None, externo: bool = False) -> str:
    if v and v.startswith("@"):
        from estudio_ia import documentos
        f = documentos.exigir_apto_externo(v[1:]) if externo else documentos.ruta_segura(v[1:])
        return f.read_text(encoding="utf-8", errors="replace")
    return v or ""


IGNORADOS = ("salidas/", "memoria/indice.sqlite*", "gasto/", "orquesta/", "agente/", "*.tmp")


def _ignorados(d) -> None:
    """Estado local que no debe entrar a Git; completa un .gitignore anterior sin quitarle líneas."""
    g = d / ".gitignore"
    hay = g.read_text(encoding="utf-8").splitlines() if g.is_file() else []
    falta = [x for x in IGNORADOS if x not in hay]
    if falta:
        g.write_text("\n".join(hay + falta) + "\n", encoding="utf-8")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="estudio", description=f"estudio-ia {VERSION}")
    ap.add_argument("--proyecto", help="proyecto esperado; si no coincide con el del repositorio, se deniega")
    sub = ap.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("diagnostico"); s.add_argument("--sondear", action="store_true")
    s = sub.add_parser("proyecto"); ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("iniciar"); x.add_argument("id"); x.add_argument("--descripcion", default="")
    ss.add_parser("ver")
    s = sub.add_parser("pausa"); s.add_argument("acc", choices=["ver", "quitar"]); s.add_argument("proveedor", nargs="?")
    sub.add_parser("bitacora")

    s = sub.add_parser("nemotron"); ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("criticar")
    x.add_argument("--problema", required=True); x.add_argument("--restricciones", default=""); x.add_argument("--evidencia", default="")
    x.add_argument("--clasificacion", required=True); x.add_argument("--modo", default="critica", choices=["critica", "contraste", "consultas"])
    x.add_argument("--timeout", type=float, default=120)
    x = ss.add_parser("ocr"); x.add_argument("--imagen", required=True); x.add_argument("--clasificacion", required=True)
    x.add_argument("--timeout", type=float, default=120)

    s = sub.add_parser("tarea", help="distribución de tareas: planificar sin ejecutar, enviar, consultar, cancelar, consumo")
    ss = s.add_subparsers(dest="acc", required=True)
    for n in ("planificar", "enviar"):
        x = ss.add_parser(n); x.add_argument("--pedido", required=True, help="archivo JSON del pedido (o @archivo)")
    x = ss.add_parser("consultar"); x.add_argument("trabajo", nargs="?"); x.add_argument("--detalle", action="store_true")
    x = ss.add_parser("cancelar"); x.add_argument("trabajo")
    x = ss.add_parser("resultado"); x.add_argument("trabajo"); x.add_argument("subtarea"); x.add_argument("--archivo", required=True)
    ss.add_parser("consumo")
    x = ss.add_parser("cotizar"); x.add_argument("--concepto", required=True); x.add_argument("--unidades", type=float, default=1)

    s = sub.add_parser("agente", help="agente de código con Nemotron Ultra (OpenCode) en una copia aislada del repositorio")
    ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("ejecutar", help="lanza una tarea; devuelve un resumen corto y un parche sin aplicar")
    x.add_argument("--tarea", required=True, help="texto o @archivo con la tarea y su criterio de aceptación")
    x.add_argument("--permitir", action="append", default=[], help='comando extra permitido, p. ej. "python3 -m pytest*"')
    x.add_argument("--timeout", type=float, default=900); x.add_argument("--fondo", action="store_true")
    x.add_argument("--clasificacion", help="por defecto, la del proyecto")
    x = ss.add_parser("ver"); x.add_argument("trabajo"); x.add_argument("--parche", action="store_true")
    x.add_argument("--max-lineas", type=int, default=300)
    ss.add_parser("listar"); ss.add_parser("instalar")
    x = ss.add_parser("aplicar"); x.add_argument("trabajo")
    x = ss.add_parser("descartar"); x.add_argument("trabajo")
    x = ss.add_parser("_correr"); x.add_argument("trabajo")

    s = sub.add_parser("modelo", help="consulta directa a un modelo externo por chat (pasa por la compuerta)")
    ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("consultar"); x.add_argument("--destino", required=True, choices=("nvidia_chat", "nvidia_ultra", "groq", "cloudflare_ai"))
    x.add_argument("--operacion", required=True, choices=("razonar", "extraer", "vision", "critica", "contraste"))
    x.add_argument("--instruccion", required=True); x.add_argument("--material", default=""); x.add_argument("--imagen")
    x.add_argument("--clasificacion", required=True); x.add_argument("--texto-libre", action="store_true", help="no exigir JSON")
    x.add_argument("--max-tokens", type=int, default=1500, help="tope de salida (máximo 6000)")

    s = sub.add_parser("fondo", help="segundo plano en un ejecutor persistente (servidor propio o nube)")
    ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("enviar"); x.add_argument("--destino", required=True, choices=("servidor", "nube"))
    x.add_argument("--tarea", required=True); x.add_argument("--texto", required=True, help="texto o @archivo")
    x.add_argument("--clasificacion", required=True); x.add_argument("--cliente-id")
    for n in ("ver", "cancelar"):
        x = ss.add_parser(n); x.add_argument("--destino", required=True, choices=("servidor", "nube")); x.add_argument("trabajo")

    s = sub.add_parser("wan"); ss = s.add_subparsers(dest="acc", required=True)
    for n in ("plan", "generar"):
        x = ss.add_parser(n); x.add_argument("--prompt", required=True); x.add_argument("--duracion", type=float, default=2.0)
        x.add_argument("--ancho", type=int, default=832); x.add_argument("--alto", type=int, default=480)
        x.add_argument("--semilla", type=int, default=42); x.add_argument("--pasos", type=int, default=4)
        x.add_argument("--imagen", help="imagen inicial PNG/JPEG: usa el Space de imagen a video (ancho y alto los fija la imagen)")
        x.add_argument("--sin-personas-reales", action="store_true", help="declaración obligatoria con --imagen")
        if n == "generar":
            x.add_argument("--clasificacion", required=True); x.add_argument("--timeout", type=float, default=600)
    x = ss.add_parser("estado"); x.add_argument("clave", nargs="?")
    x = ss.add_parser("descartar"); x.add_argument("clave"); x.add_argument("--confirmo", action="store_true")

    s = sub.add_parser("voz"); ss = s.add_subparsers(dest="acc", required=True)
    ss.add_parser("cuota"); ss.add_parser("voces")
    x = ss.add_parser("locucion"); x.add_argument("--texto", required=True); x.add_argument("--salida", required=True)
    x.add_argument("--permiso-usuario", action="store_true"); x.add_argument("--voz", help="alias del catálogo voz.voces de la política")
    x = ss.add_parser("srt"); x.add_argument("--alineacion", required=True); x.add_argument("--salida", required=True)

    s = sub.add_parser("video"); ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("maqueta"); x.add_argument("--planos", required=True, help="JSON o @archivo con [{accion,duracion}]")
    x.add_argument("--salida", required=True); x.add_argument("--ancho", type=int, default=1280); x.add_argument("--alto", type=int, default=720)
    x = ss.add_parser("montar"); x.add_argument("--clips", nargs="+", required=True); x.add_argument("--salida", required=True)
    x.add_argument("--audio"); x.add_argument("--srt"); x.add_argument("--quemar", action="store_true")
    x.add_argument("--rotulos", help="JSON [{texto,desde,hasta}]"); x.add_argument("--ancho", type=int, default=1280)
    x.add_argument("--alto", type=int, default=720); x.add_argument("--fps", type=int, default=24)
    x = ss.add_parser("verificar"); x.add_argument("archivo"); x.add_argument("--duracion", type=float); x.add_argument("--aspecto")
    x.add_argument("--audio", choices=["si", "no"]); x.add_argument("--subtitulos", choices=["si", "no"])
    x.add_argument("--fotogramas", type=int, default=0); x.add_argument("--dir")

    s = sub.add_parser("doc"); ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("extraer"); x.add_argument("archivo")
    x = ss.add_parser("auditar"); x.add_argument("archivo")
    x = ss.add_parser("recalcular"); x.add_argument("--unidades", type=float, required=True)
    x.add_argument("--precio", type=float, required=True); x.add_argument("--declarado", type=float)
    x = ss.add_parser("inspeccionar"); x.add_argument("--texto", required=True)

    s = sub.add_parser("calidad"); s.add_argument("acc", choices=["precio", "mapa"]); s.add_argument("--datos", required=True, help="JSON o @archivo")

    s = sub.add_parser("memoria"); ss = s.add_subparsers(dest="acc", required=True)
    x = ss.add_parser("alta"); x.add_argument("--tipo", required=True); x.add_argument("--titulo", required=True)
    x.add_argument("--texto", required=True, help="texto o @archivo"); x.add_argument("--clasificacion")
    x.add_argument("--url"); x.add_argument("--archivo"); x.add_argument("--ref", help="página, hoja!celda…")
    x.add_argument("--de", help="id del registro al que añade versión")
    x = ss.add_parser("buscar"); x.add_argument("consulta"); x.add_argument("--tipo"); x.add_argument("--limite", type=int, default=10)
    x = ss.add_parser("ver"); x.add_argument("id"); x.add_argument("--version", type=int)
    x = ss.add_parser("historial"); x.add_argument("id")
    x = ss.add_parser("proponer"); x.add_argument("id"); x.add_argument("--nota", default="")
    x = ss.add_parser("aprobar"); x.add_argument("id"); x.add_argument("--version", type=int, required=True, help="versión exacta revisada por el usuario")
    x.add_argument("--confirmo", action="store_true"); x.add_argument("--nota", default="")

    s = sub.add_parser("servidor"); ss = s.add_subparsers(dest="acc", required=True)
    ss.add_parser("salud")
    x = ss.add_parser("buscar"); x.add_argument("consulta")
    x = ss.add_parser("leer"); x.add_argument("id"); x.add_argument("--version", type=int)
    x = ss.add_parser("borrador"); x.add_argument("--titulo", required=True); x.add_argument("--tipo", default="documento")
    x.add_argument("--texto"); x.add_argument("--archivo"); x.add_argument("--clasificacion", required=True); x.add_argument("--de")
    x = ss.add_parser("proponer"); x.add_argument("id"); x.add_argument("--nota", default="")
    x = ss.add_parser("analizar"); x.add_argument("id"); x.add_argument("--tarea", required=True,
                      choices=["clasificar", "resumir", "compromisos", "inconsistencias", "objeciones"])
    x = ss.add_parser("estado"); x.add_argument("trabajo")

    a = ap.parse_args(argv)
    P = a.proyecto
    try:
        if P:
            pol = politica.cargar()
            if pol["proyecto"] != P:
                raise politica.Denegado("lectura cruzada de proyectos denegada: el proyecto pedido no es el del repositorio")
        r = _despachar(a, P)
    except politica.Denegado as e:
        print(json.dumps({"denegado": True, "motivo": str(e), "enviado": False}, ensure_ascii=False, indent=1))
        return 3
    print(json.dumps(r, ensure_ascii=False, indent=1, default=str))
    return 0


def _despachar(a, P):
    c, acc = a.cmd, getattr(a, "acc", None)
    if c == "diagnostico":
        from estudio_ia import diagnostico
        d = diagnostico.local()
        if a.sondear:
            d["sondeo"] = diagnostico.sondear()
        return d
    if c == "proyecto":
        f = politica.dir_estado() / "proyecto.json"
        if acc == "iniciar":
            if f.exists():
                _ignorados(f.parent)
                return {"ya_existe": True, "politica": politica.cargar()}
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(json.dumps(politica.plantilla(a.id, a.descripcion), ensure_ascii=False, indent=2), encoding="utf-8")
            _ignorados(f.parent)
            return {"creado": str(f), "nota": "Todos los destinos externos quedan desactivados hasta que el usuario defina la política."}
        return politica.cargar()
    if c == "pausa":
        if a.acc == "quitar" and a.proveedor:
            registro.quitar_pausa(a.proveedor)
        return registro.leer_pausas()
    if c == "bitacora":
        return registro.leer()
    if c == "nemotron":
        from estudio_ia import nemotron
        if acc == "criticar":
            return nemotron.criticar(problema=_txt(a.problema, True), restricciones=_txt(a.restricciones, True), evidencia=_txt(a.evidencia, True),
                                     clasificacion=a.clasificacion, modo=a.modo, timeout_s=a.timeout, proyecto=P)
        return nemotron.ocr_pagina(imagen=a.imagen, clasificacion=a.clasificacion, timeout_s=a.timeout, proyecto=P)
    if c == "tarea":
        from estudio_ia import orquestador, gasto, documentos
        if acc in ("planificar", "enviar"):
            pedido = json.loads(documentos.ruta_segura(a.pedido.lstrip("@")).read_text(encoding="utf-8"))
            if acc == "enviar":
                return orquestador.enviar(pedido)
            r = orquestador.planificar(pedido); r.pop("_normalizado", None)
            return r
        if acc == "consultar":
            return orquestador.consultar(a.trabajo, detalle=a.detalle) if a.trabajo else orquestador.listar()
        if acc == "cancelar":
            return orquestador.cancelar(a.trabajo)
        if acc == "resultado":
            return orquestador.registrar_resultado(a.trabajo, a.subtarea, a.archivo)
        if acc == "cotizar":
            return gasto.cotizar(a.concepto, a.unidades, politica.cargar())
        return orquestador.consumo()
    if c == "agente":
        from estudio_ia import agente
        if a.acc == "ejecutar":
            return agente.ejecutar(_txt(a.tarea), permitir=a.permitir, timeout_s=a.timeout, fondo=a.fondo,
                                   clasificacion=a.clasificacion)
        if a.acc == "ver":
            return agente.ver(a.trabajo, parche=a.parche, max_lineas=a.max_lineas)
        if a.acc == "instalar":
            agente.binario(); return agente.estado_instalacion()
        return {"listar": lambda: agente.listar(), "aplicar": lambda: agente.aplicar(a.trabajo),
                "descartar": lambda: agente.descartar(a.trabajo), "_correr": lambda: agente.correr(a.trabajo)}[a.acc]()
    if c == "modelo":
        from estudio_ia import modelos
        return modelos.consultar(destino=a.destino, operacion=a.operacion, instruccion=_txt(a.instruccion, True),
                                 material=_txt(a.material, True), imagen=a.imagen, clasificacion=a.clasificacion,
                                 json_esperado=not a.texto_libre, max_tokens=a.max_tokens, proyecto=P)
    if c == "fondo":
        from estudio_ia import remoto
        if acc == "enviar":
            return remoto.trabajo_enviar(destino=a.destino, tarea=a.tarea, texto=_txt(a.texto, True), clasificacion=a.clasificacion,
                                         cliente_id=a.cliente_id)
        return (remoto.trabajo_ver if acc == "ver" else remoto.trabajo_cancelar)(a.destino, a.trabajo)
    if c == "wan":
        from estudio_ia import wan
        if acc in ("plan", "generar"):
            p = wan.plan(prompt=a.prompt, duracion=a.duracion, ancho=a.ancho, alto=a.alto, semilla=a.semilla, pasos=a.pasos,
                         imagen=a.imagen, sin_personas_reales=a.sin_personas_reales)
            return p if acc == "plan" else wan.generar(p=p, clasificacion=a.clasificacion, timeout_s=a.timeout, proyecto=P)
        if acc == "estado":
            return wan.estado(a.clave)
        return wan.descartar(a.clave, a.confirmo)
    if c == "voz":
        from estudio_ia import voz
        if acc == "cuota":
            return voz.cuota(proyecto=P)
        if acc == "voces":
            return voz.voces(proyecto=P)
        if acc == "srt":
            from estudio_ia import documentos
            al = json.loads(documentos.ruta_segura(a.alineacion).read_text())
            documentos.salida_segura(a.salida).write_text(voz.srt_desde_alineacion(al), encoding="utf-8")
            return {"srt": a.salida}
        return voz.locucion(texto=_txt(a.texto), salida=a.salida, permiso_usuario=a.permiso_usuario, voz=a.voz, proyecto=P)
    if c == "video":
        from estudio_ia import edicion
        if acc == "maqueta":
            from estudio_ia import documentos
            return edicion.maqueta(json.loads(_txt(a.planos)), str(documentos.salida_segura(a.salida)), ancho=a.ancho, alto=a.alto)
        if acc == "montar":
            from estudio_ia import documentos
            return edicion.montar(a.clips, str(documentos.salida_segura(a.salida)), audio=a.audio, srt=a.srt, quemar_subtitulos=a.quemar, ancho=a.ancho,
                                  alto=a.alto, fps=a.fps, rotulos=json.loads(a.rotulos) if a.rotulos else None)
        sn = {"si": True, "no": False, None: None}
        return edicion.verificar(a.archivo, duracion=a.duracion, aspecto=a.aspecto, audio=sn[a.audio],
                                 subtitulos=sn[a.subtitulos], fotogramas=a.fotogramas, dir_fotogramas=a.dir)
    if c == "doc":
        from estudio_ia import documentos
        if acc == "extraer":
            return documentos.extraer(a.archivo)
        if acc == "auditar":
            return documentos.auditar_tabla(documentos.extraer(a.archivo))
        if acc == "recalcular":
            return documentos.recalcular(a.unidades, a.precio, a.declarado)
        return politica.inspeccionar(_txt(a.texto))
    if c == "calidad":
        from estudio_ia import calidad
        d = json.loads(_txt(a.datos))
        return calidad.caso_precio(d) if acc == "precio" else calidad.mapa_proceso(d)
    if c == "memoria":
        from estudio_ia import memoria
        if acc == "alta":
            proc = {k: v for k, v in (("url", a.url), ("archivo", a.archivo), ("ref", a.ref)) if v}
            return memoria.alta(tipo=a.tipo, titulo=a.titulo, texto=_txt(a.texto), clasificacion=a.clasificacion,
                                procedencia=proc, de=a.de, proyecto=P)
        if acc == "buscar":
            return memoria.buscar(a.consulta, tipo=a.tipo, limite=a.limite, proyecto=P)
        if acc == "ver":
            return memoria.ver(a.id, a.version, proyecto=P)
        if acc == "historial":
            return memoria.historial(a.id, proyecto=P)
        if acc == "proponer":
            return memoria.proponer(a.id, nota=a.nota, proyecto=P)
        return memoria.aprobar(a.id, version=a.version, confirmo=a.confirmo, nota=a.nota, proyecto=P)
    if c == "servidor":
        from estudio_ia import remoto
        if acc == "salud":
            return remoto.salud()
        if acc == "buscar":
            return remoto.buscar(a.consulta)
        if acc == "leer":
            return remoto.leer(a.id, a.version)
        if acc == "borrador":
            return remoto.borrador(titulo=a.titulo, tipo=a.tipo, texto=a.texto, archivo=a.archivo, clasificacion=a.clasificacion, de=a.de)
        if acc == "proponer":
            return remoto.proponer(a.id, a.nota)
        if acc == "analizar":
            return remoto.analizar(a.id, a.tarea)
        return remoto.estado(a.trabajo)
    raise politica.Denegado("orden desconocida")


if __name__ == "__main__":
    sys.exit(main())
