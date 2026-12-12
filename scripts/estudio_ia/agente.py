"""Agente de código con Nemotron Ultra (OpenCode), lanzado desde Claude Code.

Para qué: que el trabajo de leer y editar muchos archivos lo haga Nemotron Ultra y no la sesión de Claude.
Claude escribe una tarea cerrada; OpenCode con Nemotron Ultra la resuelve en una COPIA aislada del repositorio
(un clon local independiente: con un git worktree, OpenCode reconoce el repositorio original y edita ahí); Claude recibe un resumen corto y el parche, lo revisa y decide si lo aplica.

Controles en código:
- Destino `agente_ultra` en la política del proyecto (desactivado por defecto) y alcance de datos por proyecto.
- Presupuesto US$0: solo la cuota gratuita de NVIDIA. La credencial la pone el proxy del entorno: no hay clave
  en la configuración ni en variables, y se quitan del entorno del agente las variables con aspecto de secreto.
- El agente no puede: editar la política, la configuración de Claude ni .git; usar la web; delegar en otros
  agentes; salir de su copia; ejecutar comandos fuera de la lista permitida.
- Máximo dos agentes a la vez. Tiempo límite obligatorio. Nada se aplica al repositorio sin `aplicar`.
"""
from __future__ import annotations
import json, os, re, shutil, signal, subprocess, sys, time
from pathlib import Path
from . import politica, registro

VERSION_OPENCODE = "1.19.6"
DESTINO = "agente_ultra"
PROVEEDOR = "estudio-nvidia"
MAX_SIMULTANEOS = 2
TIMEOUT_DEF = 900
MAX_RESUMEN = 1500
_ID = re.compile(r"^[a-f0-9]{12}$")
_SECRETO = re.compile(r"(?i)(key|token|secret|passw|credential|auth|cookie|session)")
COMANDOS_BASE = ("ls*", "cat *", "head *", "tail *", "wc *", "grep *", "rg *",
                 "git diff*", "git status*", "git log*", "git show*")
# OpenCode compara la ruta absoluta sin la barra inicial: los patrones deben empezar por «*/».
VEDADAS = ("*/.estudio-ia/*", "*/.claude/*", "*/.claude-plugin/*", "*/.git/*", "*/.github/*", "*.env", "*/.env*",
           "*.pem", "*.key", "*/id_rsa*", "*/.ssh/*", "*/.aws/*", "*/.config/*", "*/.npmrc", "*/.netrc")
BASH_VEDADOS = ("*.estudio-ia*", "*.env*", "*.claude*", "*.git/*", "*.ssh*", "*.aws*", "*.netrc*", "*.npmrc*", "*/etc/*",
                "*/proc/*", "*~*")


# ---------------- instalación (en la máquina de la sesión, nunca en el repositorio) ----------------
def _cache() -> Path:
    return Path(os.environ.get("ESTUDIO_IA_CACHE") or Path.home() / ".cache" / "estudio-ia")


def binario(instalar: bool = True) -> Path | None:
    d = _cache() / "opencode" / VERSION_OPENCODE
    b = d / "node_modules" / ".bin" / "opencode"
    if b.exists() or not instalar:
        return b if b.exists() else None
    if not shutil.which("npm"):
        raise politica.Denegado("falta npm en esta máquina: no se puede instalar OpenCode")
    d.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(["npm", "install", "--no-audit", "--no-fund", "--prefix", str(d), f"opencode-ai@{VERSION_OPENCODE}"],
                       capture_output=True, text=True, timeout=600, stdin=subprocess.DEVNULL)
    if r.returncode or not b.exists():
        raise politica.Denegado("no se pudo instalar OpenCode: " + (r.stderr or r.stdout)[-300:])
    return b


def estado_instalacion() -> dict:
    b = binario(instalar=False)
    return {"opencode": VERSION_OPENCODE if b else None, "instalado": bool(b),
            "nota": None if b else "se instala solo en el primer uso (npm, ~10 s), fuera del repositorio"}


# ---------------- configuración del agente ----------------
def _config(modelo: str, permitir: list[str]) -> dict:
    bash = {"*": "deny", **{c: "allow" for c in COMANDOS_BASE}, **{c: "allow" for c in permitir},
            **{c: "deny" for c in BASH_VEDADOS}}                 # la última regla que coincide manda
    vedadas = {v: "deny" for v in VEDADAS}
    return {
        "$schema": "https://opencode.ai/config.json",
        "autoupdate": False, "share": "disabled",
        "model": f"{PROVEEDOR}/{modelo}", "small_model": f"{PROVEEDOR}/{modelo}",
        "provider": {PROVEEDOR: {
            "npm": "@ai-sdk/openai-compatible", "name": "NVIDIA (credencial del entorno)",
            "options": {"baseURL": f"https://{politica.DESTINOS[DESTINO]['host']}/v1"},   # sin apiKey: la pone el proxy
            "models": {modelo: {"name": "Nemotron Ultra", "tool_call": True, "limit": {"context": 128000, "output": 8000}}}}},
        "permission": {"read": {"*": "allow", **vedadas}, "edit": {"*": "allow", **vedadas}, "bash": bash,
                       "webfetch": "deny", "websearch": "deny", "task": "deny", "external_directory": "deny",
                       "question": "deny", "doom_loop": "deny"},
    }


def _entorno(cfg: Path) -> dict:
    h = _cache() / "opencode-home"
    env = {k: v for k, v in os.environ.items() if not _SECRETO.search(k)}   # el agente no hereda secretos
    env.update(XDG_CONFIG_HOME=str(h / "cfg"), XDG_DATA_HOME=str(h / "data"), XDG_CACHE_HOME=str(h / "cache"),
               XDG_STATE_HOME=str(h / "state"), OPENCODE_CONFIG=str(cfg), OPENCODE_DISABLE_AUTOUPDATE="1",
               OPENCODE_DISABLE_MODELS_FETCH="1")
    return env


# ---------------- estado ----------------
def _dir(raiz=None) -> Path:
    d = politica.dir_estado(raiz) / "agente"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _leer(tid: str, raiz=None) -> dict:
    if not _ID.match(tid or ""):
        raise politica.Denegado("identificador de trabajo inválido")
    f = _dir(raiz) / tid / "estado.json"
    if not f.is_file():
        raise politica.Denegado(f"no existe el trabajo {tid} en este proyecto")
    return json.loads(f.read_text(encoding="utf-8"))


def _guardar(e: dict, raiz=None) -> None:
    f = _dir(raiz) / e["id"] / "estado.json"
    t = f.with_suffix(f".{os.getpid()}.tmp")
    t.write_text(json.dumps(e, ensure_ascii=False, indent=1), encoding="utf-8")
    t.replace(f)


def _vivo(pid) -> bool:
    try:
        os.kill(int(pid), 0)
        return True
    except Exception:
        return False


def _git(args: list[str], cwd, **kw) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=str(cwd), capture_output=True, text=True, timeout=120,
                          stdin=subprocess.DEVNULL, **kw)


# ---------------- 1: preparar y lanzar ----------------
def ejecutar(tarea: str, *, permitir: list[str] | None = None, timeout_s: float = TIMEOUT_DEF, fondo: bool = False,
             clasificacion: str | None = None, raiz=None) -> dict:
    raiz = Path(raiz or politica.raiz_proyecto())
    tarea = (tarea or "").strip()
    if len(tarea) < 10:
        raise politica.Denegado("describe la tarea con su criterio de aceptación (al menos una frase)")
    if len(tarea) > 20000:
        raise politica.Denegado("tarea demasiado larga: divídela o deja el detalle en un archivo del repositorio")
    pol = politica.cargar(raiz)
    clas = clasificacion or pol["clasificacion_por_defecto"]
    aut = politica.autorizar(destino=DESTINO, operacion="agente", clasificacion=clas, timeout_s=timeout_s, raiz=raiz)
    permitir = [p.strip() for p in (permitir or []) if p and p.strip()]
    for p in permitir:
        if re.search(r"[;&|`$<>]|^\*|curl|wget|ssh|scp|nc |sudo|rm -rf", p):
            raise politica.Denegado(f"comando no admitido en la lista del agente: {p}")
    if _git(["rev-parse", "--show-toplevel"], raiz).returncode:
        raise politica.Denegado("el agente necesita un repositorio Git: trabaja en una copia aislada")
    activos = [e for e in listar(raiz)["trabajos"] if e["estado"] == "en_curso"]
    if len(activos) >= MAX_SIMULTANEOS:
        raise politica.Denegado(f"ya hay {MAX_SIMULTANEOS} agentes en marcha; espera o cancela uno")
    if aut["modo"] == "simulacion":
        return {"simulado": True, "enviado": False, "destino": DESTINO, "modelo": aut["modelo"],
                "aviso": "SIMULACIÓN: no se lanzó el agente ni se envió nada a NVIDIA."}
    registro.exigir_sin_pausa("nvidia", raiz)
    registro.exigir_sin_pausa(DESTINO, raiz)
    binario()                                              # instala OpenCode la primera vez, fuera del repositorio

    tid = registro.nuevo_id()[:12]
    d = _dir(raiz) / tid
    d.mkdir()
    copia = _cache() / "copias" / tid
    copia.parent.mkdir(parents=True, exist_ok=True)
    # Copia independiente: clon local + cambios sin confirmar + archivos nuevos, todo como base del parche.
    r = _git(["clone", "-q", "--local", "--no-checkout", str(raiz), str(copia)], raiz)
    head = _git(["rev-parse", "HEAD"], raiz).stdout.strip()
    if r.returncode or _git(["checkout", "-q", "--detach", head], copia).returncode:
        shutil.rmtree(d, ignore_errors=True); shutil.rmtree(copia, ignore_errors=True)
        raise politica.Denegado("no se pudo crear la copia aislada: " + r.stderr[-200:])
    _git(["remote", "remove", "origin"], copia)                      # la copia no conoce ningún remoto
    pend = subprocess.run(["git", "diff", "--binary", "HEAD"], cwd=str(raiz), capture_output=True, timeout=120).stdout
    if pend:
        subprocess.run(["git", "apply", "--whitespace=nowarn"], cwd=str(copia), input=pend, capture_output=True, timeout=120)
    nuevos = [x for x in _git(["ls-files", "--others", "--exclude-standard", "-z"], raiz).stdout.split("\0") if x]
    for rel in nuevos:
        o, dst = raiz / rel, copia / rel
        if o.is_file() and not o.is_symlink():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(o, dst)
    if pend or nuevos:
        _git(["add", "-A"], copia)
        _git(["-c", "user.name=estudio-ia", "-c", "user.email=estudio-ia@localhost", "commit", "-q", "--no-verify",
              "-m", "base local sin confirmar"], copia)
    base = _git(["rev-parse", "HEAD"], copia).stdout.strip()
    cfg = d / "opencode.json"
    cfg.write_text(json.dumps(_config(aut["modelo"], permitir), indent=1), encoding="utf-8")
    e = {"id": tid, "proyecto": pol["proyecto"], "creado": registro.ahora(), "estado": "preparado", "copia": str(copia),
         "base": base, "modelo": aut["modelo"], "clasificacion": clas, "timeout_s": timeout_s, "permitir": permitir,
         "tarea_sha": registro.sha256(tarea)[:16], "fondo": fondo}
    (d / "tarea.txt").write_text(tarea, encoding="utf-8")
    _guardar(e, raiz)
    if fondo:
        log = open(d / "fondo.log", "w")
        p = subprocess.Popen([sys.executable, str(Path(__file__).resolve().parents[1] / "estudio.py"), "agente", "_correr", tid],
                             cwd=str(raiz), stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True,
                             env={**os.environ, "ESTUDIO_IA_PROYECTO_DIR": str(raiz)})
        e.update(estado="en_curso", pid=p.pid)
        _guardar(e, raiz)
        return {"trabajo": tid, "estado": "en_curso", "fondo": True,
                "siguiente": f"consulta con `estudio agente ver {tid}`; no hay aviso automático"}
    return correr(tid, raiz)


PROMPT = """Trabajas en una copia aislada de un repositorio. Resuelve esta tarea editando los archivos necesarios.
Reglas: no hagas commits; no toques .estudio-ia, .claude, .git ni archivos de secretos; usa solo los comandos permitidos;
si no puedes terminar algo, dilo. Al final responde con un resumen breve (máximo 10 líneas): qué cambiaste, en qué
archivos y cómo lo verificaste.

TAREA:
{tarea}
"""


# ---------------- 2: ejecutar (en primer plano o en el proceso de fondo) ----------------
def correr(tid: str, raiz=None) -> dict:
    raiz = Path(raiz or politica.raiz_proyecto())
    e = _leer(tid, raiz)
    if e["estado"] not in ("preparado", "en_curso"):
        return ver(tid, raiz)
    d = _dir(raiz) / tid
    copia = Path(e["copia"])
    e.update(estado="en_curso", pid=os.getpid(), inicio=registro.ahora())
    _guardar(e, raiz)
    huella_antes = _huella(raiz)
    t0 = time.time()
    cmd = [str(binario()), "run", "--format", "json", "--dir", str(copia), "--print-logs", "--log-level", "INFO", "--model", f"{PROVEEDOR}/{e['modelo']}", "--title", f"estudio-ia {tid}",
           PROMPT.format(tarea=(d / "tarea.txt").read_text(encoding="utf-8"))]
    agotado = False
    with open(d / "eventos.jsonl", "w", encoding="utf-8") as out, open(d / "opencode.err", "w", encoding="utf-8") as err:
        p = subprocess.Popen(cmd, cwd=str(copia), stdin=subprocess.DEVNULL, stdout=out, stderr=err,
                             env={**_entorno(d / "opencode.json"), "PWD": str(copia)}, start_new_session=True)
        try:
            p.wait(timeout=float(e["timeout_s"]))
        except subprocess.TimeoutExpired:
            agotado = True
            try:
                os.killpg(p.pid, signal.SIGTERM); p.wait(timeout=10)
            except Exception:
                try:
                    os.killpg(p.pid, signal.SIGKILL)
                except Exception:
                    pass
    dur = round(time.time() - t0, 1)
    ev = _eventos(d / "eventos.jsonl")
    # el parche: todo lo que cambió en la copia respecto de la base, salvo rutas vedadas
    _git(["add", "-A"], copia)
    nombres = [x for x in _git(["diff", "--cached", "--name-only", e["base"]], copia).stdout.splitlines() if x]
    vedados = [n for n in nombres if n.startswith((".estudio-ia/", ".claude/", ".claude-plugin/", ".git/", ".github/"))
               or Path(n).name.startswith(".env")]
    parche = _git(["diff", "--cached", "--binary", e["base"], "--", ".", *[f":(exclude){v}" for v in vedados]], copia).stdout
    (d / "cambios.patch").write_text(parche, encoding="utf-8")
    stat = _git(["diff", "--cached", "--numstat", e["base"], "--", ".", *[f":(exclude){v}" for v in vedados]], copia).stdout
    archivos = []
    for l in stat.splitlines():
        a, b, n = (l.split("\t") + ["", "", ""])[:3]
        archivos.append({"ruta": n, "mas": a, "menos": b})
    rutas_fuera = _rutas_fuera(d / "eventos.jsonl", copia)
    fuera = _huella(raiz) != huella_antes or bool(rutas_fuera)
    if fuera:
        estado = "salio_de_la_copia"            # no se confía en el resultado: el usuario debe revisar su repositorio
    elif agotado:
        estado = "tiempo_agotado"
    elif ev["error"]:
        estado = "cuota" if re.search(r"429|rate.?limit|quota", ev["error"], re.I) else "fallido"
    elif p.returncode not in (0, None) and not ev["texto"]:
        estado = "fallido"
    else:
        estado = "listo" if archivos else "sin_cambios"
    e = _leer(tid, raiz)
    e.update(estado=estado, terminado=registro.ahora(), duracion_s=dur, pid=None, resumen=ev["texto"][-MAX_RESUMEN:],
             error=(ev["error"] or "")[:300] or None, fuera_de_la_copia=rutas_fuera[:20] or (["repositorio real modificado"] if fuera else []), archivos=archivos[:200], rutas_vedadas_descartadas=vedados,
             parche_sha=registro.sha256(parche)[:16] if parche else None, uso=ev["uso"], herramientas=ev["herramientas"])
    _guardar(e, raiz)
    registro.anotar(raiz, proyecto=e["proyecto"], proveedor="nvidia", modelo=e["modelo"], operacion="agente",
                    estado={"listo": "ok", "sin_cambios": "ok"}.get(estado, estado), duracion_s=dur, uso=ev["uso"],
                    costo="cuota_incluida", version_resultado=e["parche_sha"],
                    nota=f"agente {tid}; herramientas {sum(ev['herramientas'].values())}; archivos {len(archivos)}")
    return ver(tid, raiz)


def _huella(raiz) -> str:
    """Estado del repositorio real (sin el estado del plugin): si cambia durante la ejecución, algo salió de la copia."""
    st = _git(["status", "--porcelain", "-uall", "--", ".", ":(exclude).estudio-ia"], raiz).stdout
    df = _git(["diff", "HEAD", "--", ".", ":(exclude).estudio-ia"], raiz).stdout
    return registro.sha256(st + "\n" + df)


def _rutas_fuera(f: Path, copia: Path) -> list[str]:
    """Rutas absolutas que el agente intentó usar fuera de su copia (se comprueban todas las herramientas)."""
    fuera, c = [], str(copia.resolve())
    for l in f.read_text(encoding="utf-8", errors="replace").splitlines() if f.exists() else []:
        try:
            x = json.loads(l)
        except Exception:
            continue
        if x.get("type") != "tool_use":
            continue
        st = (x.get("part") or {}).get("state") or {}
        if st.get("status") != "completed":           # los intentos denegados no salieron de la copia
            continue
        inp = st.get("input") or {}
        for k in ("filePath", "path", "workdir"):
            v = inp.get(k)
            if isinstance(v, str) and v.startswith("/") and not os.path.realpath(v).startswith(c):
                fuera.append(v)
    return fuera


def _eventos(f: Path) -> dict:
    uso = {"entrada": 0, "salida": 0, "razonamiento": 0, "pasos": 0}
    herr, textos, error = {}, [], None
    for l in f.read_text(encoding="utf-8", errors="replace").splitlines() if f.exists() else []:
        try:
            x = json.loads(l)
        except Exception:
            continue
        part = x.get("part") or {}
        if x.get("type") == "step_finish":
            t = part.get("tokens") or {}
            uso["entrada"] += int(t.get("input") or 0); uso["salida"] += int(t.get("output") or 0)
            uso["razonamiento"] += int(t.get("reasoning") or 0); uso["pasos"] += 1
        elif x.get("type") == "tool_use":
            herr[part.get("tool") or "?"] = herr.get(part.get("tool") or "?", 0) + 1
        elif x.get("type") == "text" and part.get("text"):
            textos.append(part["text"])
        elif x.get("type") == "error":
            er = x.get("error") or {}
            error = json.dumps(er, ensure_ascii=False)[:500] if not isinstance(er, str) else er[:500]
    return {"uso": uso, "herramientas": herr, "texto": (textos[-1] if textos else "").strip(), "error": error}


# ---------------- 3: revisar, aplicar, descartar ----------------
def ver(tid: str, raiz=None, parche: bool = False, max_lineas: int = 300) -> dict:
    e = _leer(tid, raiz)
    if e["estado"] == "en_curso" and e.get("pid") and not _vivo(e["pid"]):
        e = {**e, "estado": "interrumpido"}                      # solo lectura: no se reescribe aquí
    r = {k: e.get(k) for k in ("id", "estado", "duracion_s", "resumen", "error", "archivos", "uso", "herramientas",
                               "rutas_vedadas_descartadas", "fuera_de_la_copia", "modelo", "proyecto")}
    r["trabajo"] = r.pop("id")
    if e["estado"] == "listo":
        r["siguiente"] = (f"revisa el parche (`estudio agente ver {tid} --parche`), luego `estudio agente aplicar {tid}` "
                          f"o `estudio agente descartar {tid}`. Es trabajo de un modelo externo: verifica antes de aplicar.")
    if parche:
        f = _dir(raiz) / tid / "cambios.patch"
        lineas = f.read_text(encoding="utf-8").splitlines() if f.exists() else []
        r["parche"] = "\n".join(lineas[:max_lineas]) + (f"\n… ({len(lineas) - max_lineas} líneas más)" if len(lineas) > max_lineas else "")
    return r


def aplicar(tid: str, raiz=None) -> dict:
    raiz = Path(raiz or politica.raiz_proyecto())
    e = _leer(tid, raiz)
    if e["estado"] != "listo":
        raise politica.Denegado(f"solo se aplica un trabajo 'listo' (este está '{e['estado']}')")
    f = _dir(raiz) / tid / "cambios.patch"
    if registro.sha256(f.read_text(encoding="utf-8"))[:16] != e.get("parche_sha"):
        raise politica.Denegado("el parche cambió después de generarse: no se aplica")
    chk = _git(["apply", "--check", "--whitespace=nowarn", str(f)], raiz)
    args = ["apply", "--whitespace=nowarn", str(f)] if chk.returncode == 0 else ["apply", "--3way", "--whitespace=nowarn", str(f)]
    r = _git(args, raiz)
    if r.returncode:
        raise politica.Denegado("el parche no aplica sobre el estado actual: " + (r.stderr or r.stdout)[-300:])
    e.update(estado="aplicado", aplicado=registro.ahora())
    _guardar(e, raiz)
    _limpiar(e, raiz)
    return {"trabajo": tid, "estado": "aplicado", "archivos": [a["ruta"] for a in e.get("archivos") or []],
            "aviso": "cambios aplicados al directorio de trabajo, sin commit; revisa y prueba antes de confirmar"}


def descartar(tid: str, raiz=None) -> dict:
    raiz = Path(raiz or politica.raiz_proyecto())
    e = _leer(tid, raiz)
    if e["estado"] == "en_curso" and e.get("pid") and _vivo(e["pid"]):
        try:
            os.killpg(int(e["pid"]), signal.SIGTERM)
        except Exception:
            pass
    e.update(estado="descartado", pid=None)
    _guardar(e, raiz)
    _limpiar(e, raiz)
    return {"trabajo": tid, "estado": "descartado"}


def _limpiar(e: dict, raiz) -> None:
    c = Path(e.get("copia") or "")
    if c.name == e["id"] and c.parent == _cache() / "copias" and c.exists():
        shutil.rmtree(c, ignore_errors=True)


def listar(raiz=None) -> dict:
    d = _dir(raiz)
    out = []
    for f in sorted(d.glob("*/estado.json"), key=lambda x: x.stat().st_mtime, reverse=True)[:50]:
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        est = e["estado"]
        if est == "en_curso" and e.get("pid") and not _vivo(e["pid"]):
            est = "interrumpido"
        out.append({"trabajo": e["id"], "estado": est, "creado": e.get("creado"), "archivos": len(e.get("archivos") or []),
                    "tokens_nvidia": sum((e.get("uso") or {}).get(k, 0) for k in ("entrada", "salida"))})
    return {"trabajos": out, "instalacion": estado_instalacion()}
