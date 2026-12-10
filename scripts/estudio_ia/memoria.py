"""Memoria por proyecto, sin servidor: registros JSON versionados en el repositorio + índice SQLite FTS5 reconstruible.

- Cada versión es un archivo inmutable: .estudio-ia/memoria/registros/<id>/v<n>.json
- Estados: borrador -> propuesta -> aprobado. Una propuesta nunca sustituye a una decisión aprobada.
- Los agentes no aprueban ni eliminan. Aprobar es una acción del usuario.
- El contenido de otro proyecto no se lee ni se indexa.
"""
from __future__ import annotations
import json, re, sqlite3, uuid
from pathlib import Path
from . import politica, registro

TIPOS = ("fuente", "decision", "documento", "reporte", "entregable", "nota")
ESTADOS = ("borrador", "propuesta", "aprobado")
MAX_TEXTO = 400_000
_IDR = re.compile(r"^[a-f0-9]{12}$")


def _base(raiz=None) -> tuple[Path, dict]:
    pol = politica.cargar(raiz)
    d = politica.dir_estado(raiz) / "memoria" / "registros"
    d.mkdir(parents=True, exist_ok=True)
    return d, pol


def _exigir_proyecto(pol: dict, proyecto: str | None) -> None:
    if proyecto and proyecto != pol["proyecto"]:
        raise politica.Denegado("lectura cruzada de proyectos denegada")


def _versiones(d: Path, rid: str) -> list[dict]:
    if not _IDR.match(rid):
        raise politica.Denegado("identificador inválido")
    out = []
    for f in sorted((d / rid).glob("v*.json"), key=lambda p: int(p.stem[1:])):
        if not f.is_symlink():
            out.append(json.loads(f.read_text(encoding="utf-8")))
    return out


def _todos(d: Path, pol: dict) -> tuple[list[dict], int]:
    regs, ajenos = [], 0
    for c in sorted(p for p in d.iterdir() if p.is_dir() and _IDR.match(p.name)):
        for v in _versiones(d, c.name):
            if v.get("proyecto") != pol["proyecto"]:
                ajenos += 1          # contenido de otro proyecto: se ignora
                continue
            regs.append(v)
    return regs, ajenos


def _escribir(d: Path, r: dict) -> None:
    c = d / r["id"]
    c.mkdir(exist_ok=True)
    f = c / f"v{r['version']}.json"
    if f.exists():
        raise politica.Denegado("la versión ya existe; las versiones son inmutables")
    f.write_text(json.dumps(r, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")


def alta(*, tipo: str, titulo: str, texto: str, clasificacion: str | None = None,
         procedencia: dict | None = None, enlaces: list | None = None, de: str | None = None,
         proyecto: str | None = None, raiz=None) -> dict:
    """Crea un borrador (o una nueva versión en borrador de 'de'). Idempotente por hash."""
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    if tipo not in TIPOS:
        raise politica.Denegado(f"tipo inválido; usa: {', '.join(TIPOS)}")
    if not titulo.strip() or len(texto) > MAX_TEXTO:
        raise politica.Denegado("título vacío o texto demasiado largo")
    clasificacion = clasificacion or pol["clasificacion_por_defecto"]
    if clasificacion not in politica.CLASIFICACIONES:
        raise politica.Denegado("clasificación inválida")
    h = registro.sha256(texto)
    regs, _ = _todos(d, pol)
    for r in regs:
        if r["hash"] == h and r["titulo"] == titulo and (de is None or r["id"] == de):
            return {**_resumen(r), "duplicado": True}
    if de:
        prev = _versiones(d, de)
        if not prev or prev[-1].get("proyecto") != pol["proyecto"]:
            raise politica.Denegado("registro base inexistente en este proyecto")
        rid, version = de, prev[-1]["version"] + 1
    else:
        rid, version = uuid.uuid4().hex[:12], 1
    r = {"id": rid, "version": version, "proyecto": pol["proyecto"], "tipo": tipo, "titulo": titulo.strip(),
         "clasificacion": clasificacion, "estado": "borrador", "fecha": registro.ahora(), "autor": "claude",
         "procedencia": procedencia or {}, "enlaces": enlaces or [], "hash": h, "texto": texto,
         "cambio": "alta" if version == 1 else f"nueva versión sobre v{version - 1}"}
    _escribir(d, r)
    _indexar(raiz)
    return _resumen(r)


def _transicion(rid: str, estado: str, autor: str, nota: str, raiz, proyecto) -> dict:
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    vs = _versiones(d, rid)
    if not vs or vs[-1].get("proyecto") != pol["proyecto"]:
        raise politica.Denegado("registro inexistente en este proyecto")
    u = vs[-1]
    if u["estado"] == estado:
        return {**_resumen(u), "sin_cambio": True}
    r = {**u, "version": u["version"] + 1, "estado": estado, "fecha": registro.ahora(), "autor": autor,
         "cambio": f"{u['estado']} -> {estado}" + (f": {nota}" if nota else "")}
    _escribir(d, r)
    _indexar(raiz)
    return _resumen(r)


def proponer(rid: str, autor: str = "claude", nota: str = "", raiz=None, proyecto=None) -> dict:
    return _transicion(rid, "propuesta", autor, nota, raiz, proyecto)


def aprobar(rid: str, *, version: int, confirmo: bool, nota: str = "", raiz=None, proyecto=None) -> dict:
    """Decisión del usuario sobre una versión concreta. Debe ser la última y estar en 'propuesta'.
    Límite conocido: en la memoria local (archivos del repositorio) esto no autentica a la persona; el control real
    es que el coordinador solo lo ejecute a petición expresa del usuario. El servidor propio sí lo exige por credencial."""
    if not confirmo:
        raise politica.Denegado("aprobar es una decisión del usuario: requiere su confirmación expresa (--confirmo)")
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    vs = [v for v in _versiones(d, rid) if v.get("proyecto") == pol["proyecto"]]
    if not vs:
        raise politica.Denegado("registro inexistente en este proyecto")
    if vs[-1]["version"] != version:
        raise politica.Denegado(f"la versión {version} no es la última ({vs[-1]['version']}): revisa de nuevo antes de aprobar")
    if vs[-1]["estado"] != "propuesta":
        raise politica.Denegado("solo se aprueba una versión en estado 'propuesta'")
    return _transicion(rid, "aprobado", "usuario", nota, raiz, proyecto)


def _resumen(r: dict) -> dict:
    return {k: r[k] for k in ("id", "version", "proyecto", "tipo", "titulo", "estado", "clasificacion", "fecha",
                              "autor", "hash", "procedencia", "cambio")} | {"cita": f"{r['id']}@v{r['version']}"}


def ver(rid: str, version: int | None = None, raiz=None, proyecto=None) -> dict:
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    vs = [v for v in _versiones(d, rid) if v.get("proyecto") == pol["proyecto"]]
    if not vs:
        raise politica.Denegado("registro inexistente en este proyecto")
    r = vs[-1] if version is None else next((v for v in vs if v["version"] == version), None)
    if r is None:
        raise politica.Denegado("versión inexistente")
    return {**_resumen(r), "texto": r["texto"], "hash_verificado": registro.sha256(r["texto"]) == r["hash"],
            "enlaces": r["enlaces"]}


def historial(rid: str, raiz=None, proyecto=None) -> list[dict]:
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    return [_resumen(v) for v in _versiones(d, rid) if v.get("proyecto") == pol["proyecto"]]


def vigente(rid: str, raiz=None) -> dict | None:
    """Última versión APROBADA (la que rige), aunque existan propuestas posteriores."""
    d, pol = _base(raiz)
    ap = [v for v in _versiones(d, rid) if v.get("proyecto") == pol["proyecto"] and v["estado"] == "aprobado"]
    return _resumen(ap[-1]) if ap else None


def _indexar(raiz=None) -> Path:
    d, pol = _base(raiz)
    db = d.parent / "indice.sqlite"
    regs, _ = _todos(d, pol)
    con = sqlite3.connect(db)
    con.executescript("DROP TABLE IF EXISTS fts; DROP TABLE IF EXISTS meta;"
                      "CREATE VIRTUAL TABLE fts USING fts5(titulo, texto, id UNINDEXED, version UNINDEXED, "
                      "tokenize='unicode61 remove_diacritics 2');"
                      "CREATE TABLE meta(id TEXT, version INT, estado TEXT, tipo TEXT, vigente INT, ultima INT);")
    porid: dict[str, list[dict]] = {}
    for r in regs:
        porid.setdefault(r["id"], []).append(r)
    for rid, vs in porid.items():
        ult = vs[-1]["version"]
        apr = [v["version"] for v in vs if v["estado"] == "aprobado"]
        for v in vs:
            if v["version"] != ult and not (apr and v["version"] == apr[-1]):
                continue             # se indexan la última versión y la aprobada vigente
            con.execute("INSERT INTO fts VALUES(?,?,?,?)", (v["titulo"], v["texto"], rid, v["version"]))
            con.execute("INSERT INTO meta VALUES(?,?,?,?,?,?)", (rid, v["version"], v["estado"], v["tipo"],
                        int(bool(apr) and v["version"] == apr[-1]), int(v["version"] == ult)))
    con.commit(); con.close()
    return db


def buscar(consulta: str, *, tipo: str | None = None, limite: int = 10, raiz=None, proyecto=None) -> dict:
    d, pol = _base(raiz)
    _exigir_proyecto(pol, proyecto)
    db = _indexar(raiz)
    terminos = re.findall(r"[\wáéíóúñü]{2,}", consulta.lower())
    if not terminos:
        return {"resultados": []}
    q = " OR ".join(f'"{t}"' for t in terminos[:12])
    con = sqlite3.connect(db)
    filas = con.execute(
        "SELECT f.id, f.version, m.estado, m.tipo, m.vigente, f.titulo, snippet(fts, 1, '«', '»', '…', 16), bm25(fts) "
        "FROM fts f JOIN meta m ON m.id=f.id AND m.version=f.version WHERE fts MATCH ? "
        + ("AND m.tipo=? " if tipo else "") +
        "ORDER BY m.vigente DESC, CASE m.estado WHEN 'aprobado' THEN 0 WHEN 'propuesta' THEN 1 ELSE 2 END, bm25(fts) "
        "LIMIT ?", (q, tipo, limite) if tipo else (q, limite)).fetchall()
    con.close()
    res = []
    for rid, ver_, est, tp, vig, tit, frag, _ in filas:
        r = next(v for v in _versiones(d, rid) if v["version"] == ver_)
        res.append({"cita": f"{rid}@v{ver_}", "titulo": tit, "tipo": tp, "estado": est, "vigente": bool(vig),
                    "fragmento": frag, "procedencia": r.get("procedencia", {}),
                    "nota": None if est == "aprobado" else "No aprobado: no sustituye decisiones vigentes."})
    return {"proyecto": pol["proyecto"], "resultados": res}
