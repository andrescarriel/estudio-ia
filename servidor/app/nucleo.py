"""Repositorio de conocimiento por proyecto: archivos en disco + catálogo SQLite FTS5 por proyecto.
Solo biblioteca estándar. Sin shell, sin SQL arbitrario, sin borrado definitivo."""
from __future__ import annotations
import hashlib, hmac, io, json, os, re, secrets, shutil, sqlite3, time, zipfile
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

TIPOS = ("fuente", "decision", "documento", "reporte", "entregable", "nota", "video", "audio", "subtitulos")
ESTADOS = ("borrador", "propuesta", "aprobado")
CLASIF = ("publico", "sintetico", "interno", "personal", "confidencial")
PERMISOS = ("leer", "escribir", "analizar", "aprobar", "descargar")
EXT = {".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
       ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".srt": "text/plain", ".txt": "text/plain",
       ".md": "text/plain", ".csv": "text/plain", ".json": "text/plain",
       ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
       ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}
MAX_ARCHIVO = int(os.environ.get("ESTUDIO_MAX_ARCHIVO_MB", "300")) * 1024 * 1024
MAX_EXPANDIDO = 200 * 1024 * 1024          # tope absoluto del contenido descomprimido de un docx/xlsx
MAX_XML = 40 * 1024 * 1024                 # tope por entrada leída en memoria
MAX_CARGAS = 5
MAX_TEXTO_TAREA = 20_000
import threading
_cerrojo_cargas = threading.Lock()
MIN_LIBRE = int(os.environ.get("ESTUDIO_MIN_LIBRE_MB", "1024")) * 1024 * 1024
_ID = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")
_HEX = re.compile(r"^[a-f0-9]{16}$")


class Error(Exception):
    def __init__(self, estado: int, motivo: str):
        super().__init__(motivo)
        self.estado, self.motivo = estado, motivo


def ahora() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


class Almacen:
    def __init__(self, raiz: str):
        self.raiz = Path(raiz)
        (self.raiz / "proyectos").mkdir(parents=True, exist_ok=True)
        os.chmod(self.raiz, 0o700)
        self.f_reg = self.raiz / "registro.json"
        if not self.f_reg.exists():
            self._guardar_reg({"proyectos": {}, "tokens": []})

    # ---------- registro de proyectos y credenciales ----------
    def _reg(self) -> dict:
        return json.loads(self.f_reg.read_text(encoding="utf-8"))

    def _guardar_reg(self, r: dict) -> None:
        tmp = self.f_reg.with_suffix(".tmp")
        tmp.write_text(json.dumps(r, indent=1, sort_keys=True), encoding="utf-8")
        os.chmod(tmp, 0o600)
        tmp.replace(self.f_reg)

    def crear_proyecto(self, pid: str) -> str:
        if not _ID.match(pid):
            raise Error(400, "identificador de proyecto inválido")
        r = self._reg()
        if pid not in r["proyectos"]:
            carpeta = f"{pid}-{secrets.token_hex(8)}"            # nombre no predecible
            (self.raiz / "proyectos" / carpeta / "objetos").mkdir(parents=True)
            (self.raiz / "proyectos" / carpeta / "texto").mkdir()
            (self.raiz / "proyectos" / carpeta / "cargas").mkdir()
            os.chmod(self.raiz / "proyectos" / carpeta, 0o700)
            r["proyectos"][pid] = {"carpeta": carpeta, "creado": ahora()}
            self._guardar_reg(r)
            self._db(pid).close()
        return pid

    def emitir_token(self, pid: str, rol: str, permisos: list[str], etiqueta: str = "") -> tuple[str, str]:
        """Devuelve (id, token). El token solo se muestra una vez; se guarda su hash."""
        r = self._reg()
        if pid not in r["proyectos"]:
            raise Error(404, "proyecto inexistente")
        if rol not in ("agente", "usuario") or not set(permisos) <= set(PERMISOS):
            raise Error(400, "rol o permisos inválidos")
        if rol == "agente" and {"aprobar", "descargar"} & set(permisos):
            raise Error(400, "un agente no puede aprobar ni usar la descarga de navegador")
        tid, tok = secrets.token_hex(4), "eia_" + secrets.token_urlsafe(32)
        r["tokens"].append({"id": tid, "hash": sha(tok.encode()), "proyecto": pid, "rol": rol,
                            "permisos": sorted(permisos), "etiqueta": etiqueta[:60], "creado": ahora(), "revocado": None})
        self._guardar_reg(r)
        return tid, tok

    def revocar_token(self, tid: str) -> bool:
        r = self._reg()
        for t in r["tokens"]:
            if t["id"] == tid and not t["revocado"]:
                t["revocado"] = ahora()
                self._guardar_reg(r)
                return True
        return False

    def vigente(self, tid: str) -> bool:
        return any(t["id"] == tid and not t["revocado"] for t in self._reg()["tokens"])

    def tokens(self) -> list[dict]:
        return [{k: v for k, v in t.items() if k != "hash"} for t in self._reg()["tokens"]]

    def autenticar(self, token: str) -> dict:
        """El proyecto y los permisos salen SIEMPRE de la credencial."""
        h = sha((token or "").encode())
        for t in self._reg()["tokens"]:
            if hmac.compare_digest(t["hash"], h):
                if t["revocado"]:
                    raise Error(401, "credencial revocada")
                return t
        raise Error(401, "credencial inválida")

    # ---------- catálogo por proyecto ----------
    def _dir(self, pid: str) -> Path:
        return self.raiz / "proyectos" / self._reg()["proyectos"][pid]["carpeta"]

    def _db(self, pid: str) -> sqlite3.Connection:
        con = sqlite3.connect(self._dir(pid) / "catalogo.sqlite", timeout=20)
        con.row_factory = sqlite3.Row
        con.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS documentos(id TEXT PRIMARY KEY, titulo TEXT, tipo TEXT, clasificacion TEXT, creado TEXT);
        CREATE TABLE IF NOT EXISTS versiones(doc_id TEXT, version INT, hash TEXT, nombre TEXT, mime TEXT, bytes INT,
            estado TEXT, autor TEXT, fecha TEXT, procedencia TEXT, cambio TEXT, PRIMARY KEY(doc_id, version));
        CREATE VIRTUAL TABLE IF NOT EXISTS fts USING fts5(titulo, texto, doc_id UNINDEXED, version UNINDEXED,
            tokenize='unicode61 remove_diacritics 2');
        CREATE TABLE IF NOT EXISTS auditoria(fecha TEXT, token_id TEXT, rol TEXT, accion TEXT, doc_id TEXT, version INT, detalle TEXT);
        CREATE TABLE IF NOT EXISTS trabajos(id TEXT PRIMARY KEY, doc_id TEXT, version INT, tarea TEXT, estado TEXT,
            resultado TEXT, creado TEXT, terminado TEXT, segundos REAL);
        CREATE TABLE IF NOT EXISTS tareas(id TEXT PRIMARY KEY, cliente_id TEXT UNIQUE, tarea TEXT, huella TEXT, texto TEXT,
            estado TEXT, resultado TEXT, revision TEXT, creado TEXT, terminado TEXT, vence REAL, segundos REAL, intentos INT DEFAULT 0);
        """)
        return con

    def _auditar(self, con, cred, accion, doc_id=None, version=None, detalle=""):
        con.execute("INSERT INTO auditoria VALUES(?,?,?,?,?,?,?)",
                    (ahora(), cred["id"], cred["rol"], accion, doc_id, version, detalle[:300]))

    def _exigir(self, cred: dict, permiso: str) -> str:
        if permiso not in cred["permisos"]:
            raise Error(403, f"la credencial no tiene permiso '{permiso}'")
        return cred["proyecto"]

    def espacio_libre(self) -> int:
        if os.environ.get("ESTUDIO_SIMULAR_DISCO_LLENO") == "1":
            return 0
        return shutil.disk_usage(self.raiz).free

    # ---------- validación de archivos (los archivos son datos; nunca se ejecutan) ----------
    @staticmethod
    def validar(nombre: str, datos: bytes) -> tuple[str, str]:
        base = os.path.basename(nombre.replace("\\", "/")).strip()
        if not base or base.startswith(".") or "\x00" in base or len(base) > 150:
            raise Error(400, "nombre de archivo inválido")
        ext = os.path.splitext(base)[1].lower()
        if ext not in EXT:
            raise Error(415, "extensión no admitida (sin macros ni ejecutables)")
        if len(datos) == 0 or len(datos) > MAX_ARCHIVO:
            raise Error(413, "archivo vacío o demasiado grande")
        c = datos[:16]
        real = ("pdf" if c[:5] == b"%PDF-" else "png" if c[:8] == b"\x89PNG\r\n\x1a\n" else "jpg" if c[:3] == b"\xff\xd8\xff"
                else "mp4" if c[4:8] == b"ftyp" else "zip" if c[:4] == b"PK\x03\x04" else "mp3" if c[:3] == b"ID3" or c[:2] in (b"\xff\xfb", b"\xff\xf3")
                else "wav" if c[:4] == b"RIFF" else "elf" if c[:4] == b"\x7fELF" else "exe" if c[:2] == b"MZ" else "otro")
        esperado = {".pdf": "pdf", ".png": "png", ".jpg": "jpg", ".jpeg": "jpg", ".mp4": "mp4", ".mp3": "mp3", ".wav": "wav",
                    ".docx": "zip", ".xlsx": "zip"}.get(ext)
        if esperado and real != esperado:
            raise Error(415, "el contenido no coincide con la extensión")
        if not esperado:
            if real in ("elf", "exe", "zip", "pdf") or b"\x00" in datos[:4096]:
                raise Error(415, "contenido binario con extensión de texto")
        if real == "zip":
            try:
                with zipfile.ZipFile(io.BytesIO(datos)) as z:
                    nombres = z.namelist()
                    if any(n.startswith("/") or ".." in n.split("/") for n in nombres):
                        raise Error(415, "contenedor con rutas peligrosas")
                    if any("vbaProject" in n or n.endswith(".bin") and "macro" in n.lower() for n in nombres):
                        raise Error(415, "documento con macros no admitido")
                    if sum(i.file_size for i in z.infolist()) > MAX_EXPANDIDO or len(nombres) > 5000:
                        raise Error(413, "contenedor con expansión excesiva")
            except zipfile.BadZipFile:
                raise Error(415, "contenedor dañado")
        return base, EXT[ext]

    @staticmethod
    def extraer_texto(nombre: str, datos: bytes) -> str:
        ext = os.path.splitext(nombre)[1].lower()

        def leer(z, n):                      # lectura acotada: nunca se expande una entrada entera sin límite
            with z.open(n) as fh:
                b = fh.read(MAX_XML + 1)
            if len(b) > MAX_XML:
                raise Error(413, "entrada demasiado grande dentro del documento")
            return b
        try:
            if ext in (".txt", ".md", ".csv", ".json", ".srt"):
                return datos.decode("utf-8", "replace")
            if ext == ".docx":
                ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
                with zipfile.ZipFile(io.BytesIO(datos)) as z:
                    raiz = ET.fromstring(leer(z, "word/document.xml"))
                return "\n".join(f"[párrafo {i}] " + "".join(t.text or "" for t in p.iter(ns + "t"))
                                 for i, p in enumerate(raiz.iter(ns + "p"), 1))
            if ext == ".xlsx":
                ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
                out = []
                with zipfile.ZipFile(io.BytesIO(datos)) as z:
                    cad = []
                    if "xl/sharedStrings.xml" in z.namelist():
                        cad = ["".join(t.text or "" for t in si.iter(ns + "t"))
                               for si in ET.fromstring(leer(z, "xl/sharedStrings.xml")).iter(ns + "si")]
                    for n in sorted(x for x in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", x)):
                        hoja = os.path.basename(n)[:-4]
                        for c in ET.fromstring(leer(z, n)).iter(ns + "c"):
                            v, f = c.find(ns + "v"), c.find(ns + "f")
                            val = v.text if v is not None else ""
                            if c.get("t") == "s" and val.isdigit():
                                val = cad[int(val)]
                            if val or f is not None:
                                out.append(f"[{hoja}!{c.get('r')}] {val}" + (f" (={f.text})" if f is not None and f.text else ""))
                return "\n".join(out)
            if ext == ".pdf":
                try:
                    from pypdf import PdfReader
                except ImportError:
                    return ""
                return "\n".join(f"[p. {i}] {(p.extract_text() or '').strip()}"
                                 for i, p in enumerate(PdfReader(io.BytesIO(datos)).pages, 1))
        except Error:
            raise
        except Exception:
            return ""
        return ""

    # ---------- operaciones ----------
    def alta(self, cred: dict, *, titulo: str, tipo: str, clasificacion: str, nombre: str, datos: bytes,
             procedencia: dict | None = None, de: str | None = None) -> dict:
        pid = self._exigir(cred, "escribir")
        if tipo not in TIPOS or clasificacion not in CLASIF or not titulo.strip() or len(titulo) > 200:
            raise Error(400, "título, tipo o clasificación inválidos")
        nombre, mime = self.validar(nombre, datos)
        if self.espacio_libre() < MIN_LIBRE + len(datos):
            raise Error(507, "espacio insuficiente en el servidor; no se guardó nada")
        h = sha(datos)
        d = self._dir(pid)
        con = self._db(pid)
        try:
            if de:
                if not _HEX.match(de) or not con.execute("SELECT 1 FROM documentos WHERE id=?", (de,)).fetchone():
                    raise Error(404, "documento base inexistente en este proyecto")
                dup = con.execute("SELECT doc_id, version FROM versiones WHERE doc_id=? AND hash=?", (de, h)).fetchone()
            else:
                dup = con.execute("SELECT v.doc_id, v.version FROM versiones v JOIN documentos d ON d.id=v.doc_id "
                                  "WHERE v.hash=? AND d.titulo=?", (h, titulo.strip())).fetchone()
            if dup:                                   # idempotente: mismo contenido, misma respuesta
                return {**self._meta(con, dup["doc_id"], dup["version"]), "duplicado": True}
            obj = d / "objetos" / h
            if not obj.exists():
                tmp = obj.with_suffix(".tmp")
                tmp.write_bytes(datos)
                os.chmod(tmp, 0o600)
                tmp.replace(obj)
            texto = self.extraer_texto(nombre, datos)
            (d / "texto" / f"{h}.txt").write_text(texto, encoding="utf-8")
            if de:
                doc_id = de
                version = con.execute("SELECT MAX(version) FROM versiones WHERE doc_id=?", (de,)).fetchone()[0] + 1
            else:
                doc_id, version = secrets.token_hex(8), 1
                con.execute("INSERT INTO documentos VALUES(?,?,?,?,?)", (doc_id, titulo.strip(), tipo, clasificacion, ahora()))
            con.execute("INSERT INTO versiones VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                        (doc_id, version, h, nombre, mime, len(datos), "borrador", f"{cred['rol']}:{cred['id']}", ahora(),
                         json.dumps(procedencia or {}, ensure_ascii=False)[:2000], "alta" if version == 1 else f"nueva versión sobre v{version - 1}"))
            self._reindexar(con, d, doc_id)
            self._auditar(con, cred, "alta", doc_id, version, nombre)
            con.commit()
            return self._meta(con, doc_id, version)
        finally:
            con.close()

    def _reindexar(self, con, d: Path, doc_id: str) -> None:
        con.execute("DELETE FROM fts WHERE doc_id=?", (doc_id,))
        tit = con.execute("SELECT titulo FROM documentos WHERE id=?", (doc_id,)).fetchone()[0]
        vs = con.execute("SELECT version, hash, estado FROM versiones WHERE doc_id=? ORDER BY version", (doc_id,)).fetchall()
        apr = [v["version"] for v in vs if v["estado"] == "aprobado"]
        for v in vs:
            if v["version"] == vs[-1]["version"] or (apr and v["version"] == apr[-1]):
                f = d / "texto" / f"{v['hash']}.txt"
                con.execute("INSERT INTO fts VALUES(?,?,?,?)", (tit, f.read_text(encoding="utf-8") if f.exists() else "", doc_id, v["version"]))

    def _meta(self, con, doc_id: str, version: int | None = None) -> dict:
        if not _HEX.match(doc_id or ""):
            raise Error(404, "documento inexistente")
        q = "SELECT d.titulo, d.tipo, d.clasificacion, v.* FROM versiones v JOIN documentos d ON d.id=v.doc_id WHERE v.doc_id=? "
        f = con.execute(q + ("AND v.version=?" if version else "ORDER BY v.version DESC LIMIT 1"),
                        (doc_id, version) if version else (doc_id,)).fetchone()
        if not f:
            raise Error(404, "documento o versión inexistente en este proyecto")
        vig = con.execute("SELECT MAX(version) FROM versiones WHERE doc_id=? AND estado='aprobado'", (doc_id,)).fetchone()[0]
        return {"id": doc_id, "version": f["version"], "cita": f"{doc_id}@v{f['version']}", "titulo": f["titulo"], "tipo": f["tipo"],
                "clasificacion": f["clasificacion"], "estado": f["estado"], "hash": f["hash"], "nombre": f["nombre"],
                "mime": f["mime"], "bytes": f["bytes"], "autor": f["autor"], "fecha": f["fecha"],
                "procedencia": json.loads(f["procedencia"] or "{}"), "cambio": f["cambio"], "version_vigente_aprobada": vig}

    def leer(self, cred: dict, doc_id: str, version: int | None = None, max_car: int = 60_000) -> dict:
        pid = self._exigir(cred, "leer")
        con = self._db(pid)
        try:
            m = self._meta(con, doc_id, version)
            f = self._dir(pid) / "texto" / f"{m['hash']}.txt"
            t = f.read_text(encoding="utf-8") if f.exists() else ""
            hist = [dict(r) for r in con.execute("SELECT version, estado, autor, fecha, cambio, hash FROM versiones WHERE doc_id=? ORDER BY version", (doc_id,))]
            return {**m, "texto": t[:max_car], "texto_truncado": len(t) > max_car, "historial": hist}
        finally:
            con.close()

    def contenido(self, cred: dict, doc_id: str, version: int | None = None, permiso: str = "leer") -> tuple[dict, bytes]:
        pid = self._exigir(cred, permiso)
        con = self._db(pid)
        try:
            m = self._meta(con, doc_id, version)
            datos = (self._dir(pid) / "objetos" / m["hash"]).read_bytes()
            if sha(datos) != m["hash"]:
                raise Error(500, "integridad: el hash almacenado no coincide")
            self._auditar(con, cred, "descarga", doc_id, m["version"])
            con.commit()
            return m, datos
        finally:
            con.close()

    def buscar(self, cred: dict, q: str, limite: int = 10) -> dict:
        pid = self._exigir(cred, "leer")
        terminos = re.findall(r"[\wáéíóúñü]{2,}", (q or "").lower())[:12]
        if not terminos:
            return {"proyecto": pid, "resultados": []}
        con = self._db(pid)
        try:
            filas = con.execute(
                "SELECT f.doc_id, f.version, v.estado, d.tipo, f.titulo, snippet(fts,1,'«','»','…',18) frag, v.nombre, v.procedencia "
                "FROM fts f JOIN versiones v ON v.doc_id=f.doc_id AND v.version=f.version JOIN documentos d ON d.id=f.doc_id "
                "WHERE fts MATCH ? ORDER BY CASE v.estado WHEN 'aprobado' THEN 0 WHEN 'propuesta' THEN 1 ELSE 2 END, bm25(fts) LIMIT ?",
                (" OR ".join(f'"{t}"' for t in terminos), max(1, min(int(limite), 50)))).fetchall()
            res = []
            for r in filas:
                ref = re.search(r"\[(p\. \d+|párrafo \d+|[^\]]+![A-Z]+\d+)\][^\[]*«", r["frag"])
                res.append({"cita": f"{r['doc_id']}@v{r['version']}", "titulo": r["titulo"], "tipo": r["tipo"], "estado": r["estado"],
                            "archivo": r["nombre"], "referencia": ref.group(1) if ref else None, "fragmento": r["frag"],
                            "procedencia": json.loads(r["procedencia"] or "{}"),
                            "nota": None if r["estado"] == "aprobado" else "No aprobado: no sustituye decisiones vigentes."})
            return {"proyecto": pid, "resultados": res}
        finally:
            con.close()

    def transicion(self, cred: dict, doc_id: str, estado: str, nota: str = "", version: int | None = None) -> dict:
        pid = self._exigir(cred, "aprobar" if estado == "aprobado" else "escribir")
        if estado == "aprobado" and cred["rol"] != "usuario":
            raise Error(403, "solo el usuario aprueba")
        con = self._db(pid)
        try:
            m = self._meta(con, doc_id)
            if estado == "aprobado":        # se aprueba exactamente la versión revisada, y solo si fue propuesta
                if version is None:
                    raise Error(400, "indica la versión exacta que apruebas")
                if version != m["version"]:
                    raise Error(409, f"la versión {version} ya no es la última ({m['version']}); revisa de nuevo")
                if m["estado"] != "propuesta":
                    raise Error(409, "solo se aprueba una versión en estado 'propuesta'")
            if m["estado"] == estado:
                return {**m, "sin_cambio": True}
            f = con.execute("SELECT * FROM versiones WHERE doc_id=? AND version=?", (doc_id, m["version"])).fetchone()
            con.execute("INSERT INTO versiones VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                        (doc_id, m["version"] + 1, f["hash"], f["nombre"], f["mime"], f["bytes"], estado,
                         f"{cred['rol']}:{cred['id']}", ahora(), f["procedencia"], f"{m['estado']} -> {estado}" + (f": {nota[:200]}" if nota else "")))
            self._reindexar(con, self._dir(pid), doc_id)
            self._auditar(con, cred, estado, doc_id, m["version"] + 1, nota)
            con.commit()
            return self._meta(con, doc_id)
        finally:
            con.close()

    def listar(self, cred: dict, permiso: str = "leer") -> list[dict]:
        pid = self._exigir(cred, permiso)
        con = self._db(pid)
        try:
            ids = [r[0] for r in con.execute("SELECT id FROM documentos ORDER BY creado DESC LIMIT 500")]
            return [self._meta(con, i) for i in ids]
        finally:
            con.close()

    # ---------- cargas reanudables ----------
    def carga_iniciar(self, cred: dict, total: int) -> dict:
        pid = self._exigir(cred, "escribir")
        if not 0 < total <= MAX_ARCHIVO:
            raise Error(413, "tamaño inválido")
        d = self._dir(pid) / "cargas"
        with _cerrojo_cargas:
            abiertas = 0
            for j in list(d.glob("*.json")):                 # purga de cargas abandonadas (24 h)
                try:
                    viejo = time.time() - json.loads(j.read_text())["creado"] > 86400
                except Exception:
                    viejo = True
                if viejo:
                    j.unlink(missing_ok=True); j.with_suffix("").unlink(missing_ok=True)
                else:
                    abiertas += 1
            if abiertas >= MAX_CARGAS:
                raise Error(429, "demasiadas cargas abiertas en este proyecto; cierra o espera")
            reservado = sum(json.loads(j.read_text())["total"] for j in d.glob("*.json"))
            if self.espacio_libre() < MIN_LIBRE + total + reservado:
                raise Error(507, "espacio insuficiente en el servidor")
            cid = secrets.token_hex(8)
            (d / cid).write_bytes(b"")
            (d / f"{cid}.json").write_text(json.dumps({"total": total, "creado": time.time()}))
        return {"carga": cid, "recibido": 0, "total": total}

    def carga_trozo(self, cred: dict, cid: str, desplazamiento: int, datos: bytes) -> dict:
        pid = self._exigir(cred, "escribir")
        if not _HEX.match(cid):
            raise Error(404, "carga inexistente")
        f = self._dir(pid) / "cargas" / cid
        with _cerrojo_cargas:                                 # comprobación y escritura atómicas
            if not f.exists():
                raise Error(404, "carga inexistente en este proyecto")
            total = json.loads(f.with_name(f"{cid}.json").read_text())["total"]
            tam = f.stat().st_size
            if desplazamiento != tam:                         # el cliente retoma desde 'recibido'
                return {"carga": cid, "recibido": tam, "total": total, "reanudar_desde": tam}
            if tam + len(datos) > total:
                raise Error(413, "excede el tamaño declarado")
            if self.espacio_libre() < MIN_LIBRE + len(datos):
                raise Error(507, "espacio insuficiente en el servidor")
            with open(f, "ab") as fh:
                fh.write(datos)
        return {"carga": cid, "recibido": tam + len(datos), "total": total}

    def carga_cerrar(self, cred: dict, cid: str, sha256: str, **meta) -> dict:
        pid = self._exigir(cred, "escribir")
        if not _HEX.match(cid):
            raise Error(404, "carga inexistente")
        f = self._dir(pid) / "cargas" / cid
        if not f.exists():
            raise Error(404, "carga inexistente en este proyecto")
        datos = f.read_bytes()
        if sha(datos) != sha256:
            raise Error(409, "el hash no coincide; reanuda o reinicia la carga")
        r = self.alta(cred, datos=datos, **meta)
        f.unlink(); f.with_name(f"{cid}.json").unlink()
        return r

    # ---------- cola de análisis (Nemotron pequeño local) ----------
    def encolar(self, cred: dict, doc_id: str, tarea: str) -> dict:
        pid = self._exigir(cred, "analizar")
        if tarea not in TAREAS:
            raise Error(400, "tarea no admitida")
        con = self._db(pid)
        try:
            m = self._meta(con, doc_id)
            pend = con.execute("SELECT COUNT(*) FROM trabajos WHERE estado IN ('en_cola','en_curso')").fetchone()[0]
            if pend >= 20:
                raise Error(429, "cola llena; consulta más tarde")
            prev = con.execute("SELECT id, estado FROM trabajos WHERE doc_id=? AND version=? AND tarea=? AND estado IN ('en_cola','en_curso','listo')",
                               (doc_id, m["version"], tarea)).fetchone()
            if prev:                                    # idempotente
                return {"trabajo": prev["id"], "estado": prev["estado"], "duplicado": True}
            tid = secrets.token_hex(8)
            con.execute("INSERT INTO trabajos VALUES(?,?,?,?,?,?,?,?,?)", (tid, doc_id, m["version"], tarea, "en_cola", None, ahora(), None, None))
            self._auditar(con, cred, "analisis", doc_id, m["version"], tarea)
            con.commit()
            return {"trabajo": tid, "estado": "en_cola"}
        finally:
            con.close()

    def trabajo(self, cred: dict, tid: str) -> dict:
        pid = self._exigir(cred, "analizar")
        if not _HEX.match(tid or ""):
            raise Error(404, "trabajo inexistente")
        con = self._db(pid)
        try:
            r = con.execute("SELECT * FROM trabajos WHERE id=?", (tid,)).fetchone()
            if not r:
                raise Error(404, "trabajo inexistente en este proyecto")
            d = dict(r)
            d["resultado"] = json.loads(d["resultado"]) if d["resultado"] else None
            d["aviso"] = "Resultado de un modelo pequeño: no es autoridad sobre cifras, contratos ni aprobaciones."
            return d
        finally:
            con.close()

    # ---------- trabajos directos: un trabajo cerrado, sin sesión de Claude ----------
    def tarea_crear(self, cred: dict, cliente_id: str, tarea: str, texto: str, vence_horas: float = 72) -> dict:
        """Idempotente por (proyecto, cliente_id): reenviar devuelve el mismo trabajo. El proyecto sale de la credencial."""
        pid = self._exigir(cred, "analizar")
        if tarea not in TAREAS:
            raise Error(400, "tarea no admitida")
        if not re.fullmatch(r"[A-Za-z0-9._:-]{8,80}", cliente_id or ""):
            raise Error(400, "cliente_id inválido (8 a 80 caracteres: letras, dígitos . _ : -)")
        if not texto.strip() or len(texto) > MAX_TEXTO_TAREA:
            raise Error(413, f"texto vacío o mayor a {MAX_TEXTO_TAREA} caracteres")
        huella = sha((tarea + "\n" + texto).encode())
        con = self._db(pid)
        try:
            con.execute("BEGIN IMMEDIATE")
            prev = con.execute("SELECT id, estado, huella FROM tareas WHERE cliente_id=?", (cliente_id,)).fetchone()
            if prev:
                con.execute("ROLLBACK")
                if prev["huella"] != huella:
                    raise Error(409, "ese cliente_id ya se usó con otro contenido")
                return {"trabajo": prev["id"], "estado": prev["estado"], "duplicado": True}
            if con.execute("SELECT COUNT(*) FROM tareas WHERE estado IN ('en_cola','en_curso')").fetchone()[0] >= 50:
                con.execute("ROLLBACK")
                raise Error(429, "cola llena; consulta más tarde")
            tid = secrets.token_hex(8)
            con.execute("INSERT INTO tareas VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                        (tid, cliente_id, tarea, huella, texto, "en_cola", None, "pendiente", ahora(), None,
                         time.time() + max(1.0, min(float(vence_horas), 720.0)) * 3600, None, 0))
            self._auditar(con, cred, "tarea", None, None, f"{tarea} {huella[:12]}")
            con.execute("COMMIT")
            return {"trabajo": tid, "estado": "en_cola"}
        finally:
            con.close()

    def tarea_ver(self, cred: dict, tid: str) -> dict:
        pid = self._exigir(cred, "analizar")
        if not _HEX.match(tid or ""):
            raise Error(404, "trabajo inexistente")
        con = self._db(pid)
        try:
            r = con.execute("SELECT id, tarea, huella, estado, resultado, revision, creado, terminado, vence, segundos, intentos "
                            "FROM tareas WHERE id=?", (tid,)).fetchone()
            if not r:
                raise Error(404, "trabajo inexistente en este proyecto")
            d = dict(r)
            d["resultado"] = json.loads(d["resultado"]) if d["resultado"] else None
            if d["revision"] == "purgado":
                d["resultado_purgado"] = True          # terminó, pero su contenido se eliminó al vencer la retención
            d["aviso"] = ("Resultado de un modelo pequeño, SIN revisar: queda pendiente de revisión por Claude o por una persona. "
                          "No es autoridad sobre cifras, contratos ni aprobaciones.")
            return d
        finally:
            con.close()

    def tarea_cancelar(self, cred: dict, tid: str) -> dict:
        pid = self._exigir(cred, "analizar")
        if not _HEX.match(tid or ""):
            raise Error(404, "trabajo inexistente")
        con = self._db(pid)
        try:
            con.execute("BEGIN IMMEDIATE")
            r = con.execute("SELECT estado FROM tareas WHERE id=?", (tid,)).fetchone()
            if not r:
                con.execute("ROLLBACK")
                raise Error(404, "trabajo inexistente en este proyecto")
            nuevo = {"en_cola": "cancelado", "en_curso": "cancelando"}.get(r["estado"], r["estado"])
            con.execute("UPDATE tareas SET estado=?, texto=CASE WHEN ?='cancelado' THEN NULL ELSE texto END WHERE id=?", (nuevo, nuevo, tid))
            self._auditar(con, cred, "tarea_cancelar", None, None, tid)
            con.execute("COMMIT")
            return {"trabajo": tid, "estado": nuevo,
                    "aviso": {"cancelado": "no se ejecutará", "cancelando": "la inferencia ya empezó y no se puede detener; su resultado se descartará"
                              }.get(nuevo, "el trabajo ya había terminado; no cambia")}
        finally:
            con.close()

    def siguiente_tarea(self) -> tuple[str, dict] | None:
        for pid in self.proyectos():
            con = self._db(pid)
            try:
                # Hay un único trabajador: si está buscando tarea, cualquier 'en_curso' es un resto huérfano.
                con.execute("UPDATE tareas SET estado=CASE WHEN intentos>=3 THEN 'fallido' ELSE 'en_cola' END WHERE estado='en_curso'")
                con.execute("UPDATE tareas SET estado='cancelado', texto=NULL WHERE estado='cancelando'")
                # El vencimiento solo cambia el estado de lo que no terminó; a lo terminado le purga el contenido.
                con.execute("UPDATE tareas SET estado='vencido', texto=NULL WHERE vence<? AND estado IN ('en_cola')", (time.time(),))
                con.execute("UPDATE tareas SET texto=NULL, resultado=NULL, revision='purgado' WHERE vence<? AND estado NOT IN ('en_cola','en_curso','cancelando') "
                            "AND (resultado IS NOT NULL OR texto IS NOT NULL)", (time.time(),))
                r = con.execute("SELECT id, tarea, texto FROM tareas WHERE estado='en_cola' ORDER BY creado LIMIT 1").fetchone()
                if r:                              # transición atómica: solo un trabajador gana la tarea
                    n = con.execute("UPDATE tareas SET estado='en_curso', intentos=intentos+1 WHERE id=? AND estado='en_cola'", (r["id"],)).rowcount
                    con.commit()
                    if n == 1:
                        return pid, dict(r)
                con.commit()
            finally:
                con.close()
        return None

    def cerrar_tarea(self, pid: str, tid: str, estado: str, resultado: dict, segundos: float) -> None:
        con = self._db(pid)
        try:
            con.execute("BEGIN IMMEDIATE")
            actual = con.execute("SELECT estado FROM tareas WHERE id=?", (tid,)).fetchone()
            if actual and actual["estado"] == "cancelando":       # se canceló mientras corría: el resultado se descarta
                con.execute("UPDATE tareas SET estado='cancelado', texto=NULL, terminado=?, segundos=? WHERE id=?", (ahora(), round(segundos, 1), tid))
            elif actual and actual["estado"] == "en_curso":
                con.execute("UPDATE tareas SET estado=?, resultado=?, texto=NULL, terminado=?, segundos=? WHERE id=?",
                            (estado, json.dumps(resultado, ensure_ascii=False), ahora(), round(segundos, 1), tid))
            con.execute("COMMIT")
        finally:
            con.close()

    def proyectos(self) -> list[str]:
        return sorted(self._reg()["proyectos"])

    def siguiente_trabajo(self) -> tuple[str, dict, str] | None:
        for pid in self.proyectos():
            con = self._db(pid)
            try:
                r = con.execute("SELECT * FROM trabajos WHERE estado='en_cola' ORDER BY creado LIMIT 1").fetchone()
                if r:
                    con.execute("UPDATE trabajos SET estado='en_curso' WHERE id=?", (r["id"],))
                    con.commit()
                    h = con.execute("SELECT hash FROM versiones WHERE doc_id=? AND version=?", (r["doc_id"], r["version"])).fetchone()[0]
                    f = self._dir(pid) / "texto" / f"{h}.txt"
                    return pid, dict(r), f.read_text(encoding="utf-8") if f.exists() else ""
            finally:
                con.close()
        return None

    def cerrar_trabajo(self, pid: str, tid: str, estado: str, resultado: dict, segundos: float) -> None:
        con = self._db(pid)
        con.execute("UPDATE trabajos SET estado=?, resultado=?, terminado=?, segundos=? WHERE id=?",
                    (estado, json.dumps(resultado, ensure_ascii=False), ahora(), round(segundos, 1), tid))
        con.commit(); con.close()

    def recuperar_trabajos(self) -> None:
        """Tras un reinicio, lo que quedó 'en_curso' vuelve a la cola (el servidor no depende de la sesión de Claude)."""
        for pid in self.proyectos():
            con = self._db(pid)
            con.execute("UPDATE trabajos SET estado='en_cola' WHERE estado='en_curso'")
            # una tarea que tumbó el proceso tres veces no se reintenta indefinidamente
            con.execute("UPDATE tareas SET estado=CASE WHEN intentos>=3 THEN 'fallido' ELSE 'en_cola' END WHERE estado='en_curso'")
            con.execute("UPDATE tareas SET estado='cancelado', texto=NULL WHERE estado='cancelando'")
            con.commit(); con.close()


TAREAS = {
    "clasificar": "Clasifica el texto en UNA categoría: contrato, factura, reporte, acta, correo, propuesta, otro. Responde JSON {\"categoria\":..., \"motivo\":...}.",
    "resumir": "Resume el texto en máximo 3 frases, sin añadir datos que no estén. Responde JSON {\"resumen\":...}.",
    "compromisos": "Extrae los compromisos del texto. Responde JSON {\"compromisos\":[{\"responsable\":...,\"accion\":...,\"fecha\":...}]}. Usa null si falta un dato.",
    "inconsistencias": "Señala inconsistencias internas del texto (cifras, fechas, nombres que se contradicen). Responde JSON {\"inconsistencias\":[{\"descripcion\":...,\"cita\":...}]}.",
    "objeciones": "Da las 3 objeciones más sólidas a la propuesta del texto. Responde JSON {\"objeciones\":[{\"objecion\":...,\"evidencia_que_la_refutaria\":...}]}.",
}
