"""Lectura mecánica de un lote de documentos: duplicados, versiones, discrepancias, faltantes y reparto.

Todo con código, sin modelos. No decide qué versión es la correcta: conserva las discrepancias con su procedencia.
"""
from __future__ import annotations
import re
from pathlib import Path
from . import documentos, politica, registro

EXT = {".txt", ".md", ".csv", ".pdf", ".docx", ".xlsx"}
MAX_ARCHIVOS = 500
_CAMPO = re.compile(r"^\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ][\wÁÉÍÓÚÜÑáéíóúüñ ./-]{0,40}?)\s*[:=]\s*(.+?)\s*$")
_VER_NOMBRE = re.compile(r"(?i)^(.*?)[ _.-]*(?:v|ver|version|rev)[ _.-]*(\d{1,3})$")
_IDS = ("documento", "doc", "id", "contrato", "referencia")
_REFS = ("anexo", "reemplaza a", "sustituye a", "ver documento", "depende de")


def _norm(t: str) -> str:
    return re.sub(r"\s+", " ", t).strip().lower()


def _clave(s: str) -> str:
    return _norm(s).replace("ó", "o").replace("á", "a").replace("é", "e").replace("í", "i").replace("ú", "u")


def _leer(p: Path, raiz) -> str:
    if p.suffix.lower() in (".txt", ".md"):
        return p.read_text(encoding="utf-8", errors="replace")
    return documentos.texto_plano(documentos.extraer(str(p), raiz))


def analizar(carpeta: str, raiz=None) -> dict:
    base = documentos.ruta_segura(carpeta, raiz, carpeta=True)
    raiz_p = (raiz or politica.raiz_proyecto()).resolve()
    archivos = sorted(f for f in base.rglob("*") if f.is_file() and not f.is_symlink() and f.suffix.lower() in EXT)
    if len(archivos) > MAX_ARCHIVOS:
        raise politica.Denegado(f"lote de más de {MAX_ARCHIVOS} archivos; divídelo por carpeta")
    items, ilegibles, por_hash = [], [], {}
    for f in archivos:
        rel = str(f.relative_to(raiz_p))
        try:
            documentos.ruta_segura(rel, raiz)                 # cada archivo pasa por las rutas vedadas del proyecto
            txt = _leer(f, raiz)
        except Exception as e:
            ilegibles.append({"archivo": rel, "motivo": str(e)[:120]})
            continue
        campos = {}
        for n, linea in enumerate(txt.splitlines(), 1):
            m = _CAMPO.match(linea)
            if m and _clave(m.group(1)) not in campos:
                campos[_clave(m.group(1))] = {"valor": m.group(2), "linea": n}
        mv = _VER_NOMBRE.match(f.stem)
        ident = next((campos[k]["valor"] for k in _IDS if k in campos), None) or (mv.group(1) if mv else f.stem)
        mc = re.fullmatch(r"\s*(?:v|ver|versi[oó]n|rev)?\.?\s*(\d{1,4})\s*", campos["version"]["valor"], re.I) if "version" in campos else None
        version = int(mc.group(1)) if mc else (int(mv.group(2)) if mv else 1)     # una fecha en «Versión» no es un número de versión
        h = registro.sha256(_norm(txt))
        it = {"archivo": rel, "documento": _clave(ident), "version": version, "hash": h[:16], "caracteres": len(txt),
              "fecha": (campos.get("fecha") or {}).get("valor"), "campos": campos}
        if h in por_hash:
            it["duplicado_de"] = por_hash[h]
        else:
            por_hash[h] = rel
        items.append(it)
    unicos = [i for i in items if "duplicado_de" not in i]
    grupos = {}
    for i in unicos:
        grupos.setdefault(i["documento"], []).append(i)
    docs, faltantes = [], []
    for ident, vs in sorted(grupos.items()):
        vs.sort(key=lambda i: i["version"])
        nums = [v["version"] for v in vs]
        repetidas = sorted({n for n in nums if nums.count(n) > 1})
        huecos = sorted(set(range(min(nums), max(nums) + 1)) - set(nums)) if max(nums) - min(nums) <= 50 else None
        if huecos is None:
            faltantes.append({"documento": ident, "falta": f"numeración de versiones con un salto grande ({min(nums)} a {max(nums)})",
                              "motivo": "no se enumeran los huecos: revisa cómo se numeran las versiones"})
        for n in huecos or []:
            faltantes.append({"documento": ident, "falta": f"versión {n}", "motivo": "hay versiones anteriores y posteriores"})
        disc = []
        for campo in sorted({c for v in vs for c in v["campos"]} - {"version", "fecha"} - set(_IDS)):
            vals = [(v, v["campos"][campo]) for v in vs if campo in v["campos"]]
            if len({_norm(x["valor"]) for _, x in vals}) > 1:
                disc.append({"campo": campo, "valores": [{"version": v["version"], "valor": x["valor"], "archivo": v["archivo"],
                                                           "linea": x["linea"]} for v, x in vals]})
        for v in vs:
            for k in _REFS:
                if k in v["campos"]:
                    ref = _clave(v["campos"][k]["valor"])
                    if ref not in grupos:
                        faltantes.append({"documento": ident, "falta": v["campos"][k]["valor"],
                                          "motivo": f"referido en {v['archivo']} línea {v['campos'][k]['linea']} ({k}) y ausente del lote"})
        docs.append({"documento": ident, "versiones": [{k: v[k] for k in ("version", "archivo", "fecha", "hash", "caracteres")} for v in vs],
                     "version_mas_alta": max(nums), "versiones_con_mismo_numero": repetidas, "discrepancias": disc})
    return {"carpeta": str(base.relative_to(raiz_p)), "archivos": len(archivos), "documentos_distintos": len(docs),
            "duplicados": [{"archivo": i["archivo"], "identico_a": i["duplicado_de"]} for i in items if "duplicado_de" in i],
            "documentos": docs, "faltantes": faltantes, "ilegibles": ilegibles,
            "aviso": "La versión más alta no equivale a versión aprobada. Las discrepancias se conservan con su procedencia; "
                     "resolverlas exige leer las versiones juntas, no por separado."}


def reparto(analisis: dict, trabajadores: int = 2) -> dict:
    """Reparte por documento completo (todas sus versiones juntas), nunca por fragmento. Los duplicados no se reparten."""
    trabajadores = max(1, min(int(trabajadores), 2))
    cargas = [{"trabajador": n + 1, "documentos": [], "caracteres": 0} for n in range(trabajadores)]
    for d in sorted(analisis["documentos"], key=lambda d: -sum(v["caracteres"] for v in d["versiones"])):
        c = min(cargas, key=lambda c: c["caracteres"])
        c["documentos"].append(d["documento"])
        c["caracteres"] += sum(v["caracteres"] for v in d["versiones"])
    con_disc = [d["documento"] for d in analisis["documentos"] if d["discrepancias"]]
    return {"cargas": cargas, "requieren_contexto_compartido": con_disc,
            "justificacion": (f"{analisis['documentos_distintos']} documentos distintos tras descartar "
                              f"{len(analisis['duplicados'])} duplicados exactos. Cada documento viaja con todas sus versiones "
                              f"para no separar una cláusula de su excepción. Los {len(con_disc)} con versiones opuestas necesitan "
                              "un solo lector con ambas versiones a la vista. Máximo dos trabajadores a la vez.")}
