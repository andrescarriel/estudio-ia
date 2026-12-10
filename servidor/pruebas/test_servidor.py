"""Pruebas del servidor en loopback con datos ficticios (SIMULACIÓN de infraestructura: no es el servidor desplegado).
Ejecutar: python3 -m unittest discover -s servidor/pruebas -v"""
import base64, hashlib, json, os, shutil, socket, subprocess, sys, tempfile, threading, time, unittest, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "app"


def puerto_libre():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


class OllamaFalso(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Length", "2"); self.end_headers(); self.wfile.write(b"{}")
    def do_POST(self):
        self.rfile.read(int(self.headers["Content-Length"]))
        b = json.dumps({"message": {"content": json.dumps({"resumen": "resumen ficticio"})}}).encode()
        self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)


class Servidor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.datos = tempfile.mkdtemp(prefix="eia-srv-")
        cls.puerto, cls.p_ollama = puerto_libre(), puerto_libre()
        cls.env = {**os.environ, "ESTUDIO_DATOS": cls.datos, "ESTUDIO_PUERTO": str(cls.puerto), "ESTUDIO_MIN_LIBRE_MB": "1",
                   "ESTUDIO_OLLAMA": f"http://127.0.0.1:{cls.p_ollama}", "ESTUDIO_TIMEOUT_MODELO": "5", "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"}
        g = lambda *a: subprocess.run([sys.executable, str(APP / "gestion.py"), "--datos", cls.datos, *a], capture_output=True, text=True, check=True)
        cls.g = staticmethod(g)
        g("proyecto", "alfa"); g("proyecto", "beta")
        cls.t_a = g("token", "alfa", "--rol", "agente").stdout.strip()
        cls.t_b = g("token", "beta", "--rol", "agente").stdout.strip()
        cls.t_lectura = g("token", "alfa", "--rol", "agente", "--permisos", "leer").stdout.strip()
        cls.t_usuario = g("token", "alfa", "--rol", "usuario").stdout.strip()
        cls.proc = None
        cls.arrancar()

    @classmethod
    def arrancar(cls, **extra):
        if cls.proc:
            cls.proc.terminate(); cls.proc.wait(10)
        cls.proc = subprocess.Popen([sys.executable, str(APP / "servidor.py")], env={**cls.env, **extra}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", cls.puerto), 0.2).close(); return
            except OSError:
                time.sleep(0.1)
        raise RuntimeError("el servidor no arrancó")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate(); cls.proc.wait(10); shutil.rmtree(cls.datos, True)

    def http(self, metodo, ruta, token=None, cuerpo=None, crudo=None, cab=None):
        h = dict(cab or {})
        if token:
            h["Authorization"] = "Bearer " + token
        datos = crudo if crudo is not None else (json.dumps(cuerpo).encode() if cuerpo is not None else None)
        req = urllib.request.Request(f"http://127.0.0.1:{self.puerto}{ruta}", data=datos, method=metodo, headers=h)
        op = urllib.request.build_opener(urllib.request.ProxyHandler({}), type("N", (urllib.request.HTTPRedirectHandler,), {"redirect_request": lambda *a, **k: None}))
        try:
            with op.open(req, timeout=20) as r:
                return r.status, r.read(), dict(r.headers)
        except urllib.error.HTTPError as e:
            return e.code, e.read(), dict(e.headers)

    def alta(self, token, texto, titulo="Acta ficticia", de=None, nombre="acta.txt", **k):
        return self.http("POST", "/v1/borradores", token, {"titulo": titulo, "tipo": "documento", "clasificacion": "sintetico", "nombre": nombre,
                                                            "contenido_b64": base64.b64encode(texto if isinstance(texto, bytes) else texto.encode()).decode(), "de": de, **k})

    def test_01_dos_versiones_busqueda_referencia_y_hash(self):
        t1 = "Acta ficticia. El comité acordó un presupuesto de 240 dólares para el piloto."
        e, b, _ = self.alta(self.t_a, t1); d1 = json.loads(b)
        self.assertEqual((e, d1["version"], d1["estado"]), (201, 1, "borrador"))
        self.assertTrue(json.loads(self.alta(self.t_a, t1)[1])["duplicado"])                       # idempotente
        t2 = t1 + " Revisión: se añade responsable ficticia, Ana Prueba."
        d2 = json.loads(self.alta(self.t_a, t2, de=d1["id"])[1])
        self.assertEqual(d2["version"], 2)
        r = json.loads(self.http("GET", "/v1/buscar?q=presupuesto", self.t_a)[1])["resultados"]
        self.assertEqual(r[0]["cita"], f"{d1['id']}@v2"); self.assertEqual(r[0]["archivo"], "acta.txt"); self.assertIn("«presupuesto»", r[0]["fragmento"])
        v1 = json.loads(self.http("GET", f"/v1/documentos/{d1['id']}?version=1", self.t_a)[1])
        self.assertEqual(v1["texto"], t1); self.assertEqual(len(v1["historial"]), 2)                # la versión anterior se conserva
        e, datos, cab = self.http("GET", f"/v1/documentos/{d1['id']}/contenido?version=2", self.t_a)
        self.assertEqual(hashlib.sha256(datos).hexdigest(), d2["hash"]); self.assertEqual(cab["X-Content-SHA256"], d2["hash"]); self.assertEqual(datos, t2.encode())
        self.__class__.doc = d1["id"]

    def test_02_lectura_cruzada_denegada_y_alcance_por_credencial(self):
        self.assertEqual(self.http("GET", f"/v1/documentos/{self.doc}", self.t_b)[0], 404)
        self.assertEqual(json.loads(self.http("GET", "/v1/buscar?q=presupuesto", self.t_b)[1])["resultados"], [])
        e, b, _ = self.alta(self.t_b, "nota de beta", titulo="Nota beta", proyecto="alfa")           # el cuerpo no eleva el alcance
        self.assertEqual(e, 201)
        self.assertEqual(json.loads(self.http("GET", "/v1/buscar?q=beta", self.t_a)[1])["resultados"], [])
        self.assertEqual(json.loads(self.http("GET", "/v1/salud", self.t_b)[1])["proyecto"], "beta")
        self.assertEqual(self.http("GET", "/v1/salud")[0], 401)
        self.assertEqual(self.http("GET", "/v1/salud", "eia_inventado")[0], 401)

    def test_03_permisos_lectura_escritura_y_aprobacion(self):
        self.assertEqual(self.alta(self.t_lectura, "x", titulo="No debe entrar")[0], 403)
        self.assertEqual(self.http("POST", f"/v1/documentos/{self.doc}/aprobar", self.t_a, {})[0], 403)   # un agente no aprueba
        self.assertEqual(json.loads(self.http("POST", f"/v1/documentos/{self.doc}/proponer", self.t_a, {"nota": "lista"})[1])["estado"], "propuesta")
        self.assertEqual(self.http("POST", f"/v1/documentos/{self.doc}/aprobar", self.t_usuario, {})[0], 400)       # exige versión exacta
        self.assertEqual(self.http("POST", f"/v1/documentos/{self.doc}/aprobar", self.t_usuario, {"version": 2})[0], 409)  # ya no es la última
        ap = json.loads(self.http("POST", f"/v1/documentos/{self.doc}/aprobar", self.t_usuario, {"version": 3})[1])
        self.assertEqual(ap["estado"], "aprobado")
        d = json.loads(self.alta(self.t_a, "Propuesta ficticia: subir el presupuesto a 300 dólares.", de=self.doc)[1])
        self.assertEqual(d["estado"], "borrador"); self.assertEqual(d["version_vigente_aprobada"], ap["version"])
        self.assertEqual(self.http("POST", f"/v1/documentos/{self.doc}/aprobar", self.t_usuario, {"version": d["version"]})[0], 409)  # borrador sin proponer
        r = json.loads(self.http("GET", "/v1/buscar?q=presupuesto", self.t_a)[1])["resultados"]
        self.assertEqual(r[0]["estado"], "aprobado")                                               # lo aprobado va primero
        for m, ruta in (("DELETE", f"/v1/documentos/{self.doc}"), ("POST", "/v1/shell"), ("POST", "/v1/sql"), ("GET", "/v1/../registro.json")):
            self.assertIn(self.http(m, ruta, self.t_a, {} if m == "POST" else None)[0], (404, 501))

    def test_04_validacion_de_archivos(self):
        for nombre, datos in (("x.exe", b"MZ..."), ("macro.xlsm", b"PK\x03\x04"), ("falso.pdf", b"MZ ejecutable"), ("../../etc/passwd", b"x"),
                              ("oculto.txt", b"\x7fELF\x00\x00"), (".env", b"x")):
            self.assertIn(self.alta(self.t_a, datos, titulo="malo " + nombre, nombre=nombre)[0], (400, 415), nombre)
        e, b, _ = self.alta(self.t_a, b"contenido", titulo="ruta", nombre="../../fuera.txt")
        self.assertEqual(json.loads(b)["nombre"], "fuera.txt")                                     # el nombre nunca es una ruta
        self.assertFalse(list(Path(self.datos).parent.glob("fuera.txt")))

    def test_04b_bomba_zip_y_conexiones_lentas(self):
        import io, zipfile
        b = io.BytesIO()
        with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("word/document.xml", b"<a>" + b"0" * (210 * 1024 * 1024) + b"</a>")
        self.assertEqual(self.alta(self.t_a, b.getvalue(), titulo="bomba", nombre="bomba.docx")[0], 413)
        abiertas = []
        for _ in range(9):                                                                          # clientes que no envían el cuerpo
            s = socket.create_connection(("127.0.0.1", self.puerto)); abiertas.append(s)
            s.sendall(b"POST /descargas/entrar HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\n")
        t0 = time.time()
        e = self.http("GET", "/v1/salud", self.t_a)[0]
        for s in abiertas:
            s.close()
        self.assertIn(e, (200, 503)); self.assertLess(time.time() - t0, 45)
        time.sleep(0.5)
        self.assertEqual(self.http("GET", "/v1/salud", self.t_a)[0], 200)
        s = socket.create_connection(("127.0.0.1", self.puerto))                                    # el cuerpo no se reinterpreta como otra petición
        contrabando = f"GET /v1/salud HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer {self.t_b}\r\n\r\n".encode()
        s.sendall(b"POST /v1/analisis HTTP/1.1\r\nHost: x\r\nContent-Length: " + str(len(contrabando)).encode() + b"\r\n\r\n" + contrabando)
        s.settimeout(5); resp = b""
        try:
            while True:
                c = s.recv(4096)
                if not c:
                    break
                resp += c
        except OSError:
            pass
        s.close()
        self.assertEqual(resp.count(b"HTTP/1.1 "), 1); self.assertNotIn(b"beta", resp)
        self.assertEqual(self.http("POST", "/v1/borradores", self.t_a, crudo=b"x", cab={"Content-Length": "-1"})[0], 400)

    def test_05_descarga_de_navegador_con_credencial_de_usuario(self):
        self.assertIn(b"credencial de usuario", self.http("GET", "/descargas")[1])
        self.assertEqual(self.http("POST", "/descargas/entrar", crudo=("t=" + self.t_a).encode())[0], 403)   # token de agente rechazado
        e, _, cab = self.http("POST", "/descargas/entrar", crudo=("t=" + self.t_usuario).encode())
        self.assertEqual(e, 303); galleta = cab["Set-Cookie"].split(";")[0]
        self.assertIn("HttpOnly", cab["Set-Cookie"]); self.assertNotIn(self.t_usuario, cab["Set-Cookie"])
        pagina = self.http("GET", "/descargas", cab={"Cookie": galleta})[1].decode()
        self.assertIn("acta.txt", pagina); self.assertNotIn("eia_", pagina)
        e, datos, cab2 = self.http("GET", f"/descargas/archivo?id={self.doc}&version=1", cab={"Cookie": galleta})
        self.assertEqual(hashlib.sha256(datos).hexdigest(), cab2["X-Content-SHA256"])
        self.assertEqual(self.http("GET", f"/descargas/archivo?id={self.doc}")[0], 401)
        t2 = self.g("token", "alfa", "--rol", "usuario").stdout.strip()                             # revocar invalida también la sesión
        g2 = self.http("POST", "/descargas/entrar", crudo=("t=" + t2).encode())[2]["Set-Cookie"].split(";")[0]
        tid = [t["id"] for t in json.loads(self.g("tokens").stdout) if t["rol"] == "usuario"][-1]
        self.g("revocar", tid)
        self.assertEqual(self.http("GET", f"/descargas/archivo?id={self.doc}&version=1", cab={"Cookie": g2})[0], 401)

    def test_06_carga_reanudable(self):
        datos = os.urandom(300_000); h = hashlib.sha256(datos).hexdigest()
        datos = b"texto ficticio grande\n" + base64.b64encode(datos); h = hashlib.sha256(datos).hexdigest()
        c = json.loads(self.http("POST", "/v1/cargas", self.t_a, {"total": len(datos)})[1])["carga"]
        self.http("PUT", f"/v1/cargas/{c}?desplazamiento=0", self.t_a, crudo=datos[:100_000])
        r = json.loads(self.http("PUT", f"/v1/cargas/{c}?desplazamiento=5", self.t_a, crudo=b"x")[1])   # cliente desincronizado
        self.assertEqual(r["reanudar_desde"], 100_000)
        self.http("PUT", f"/v1/cargas/{c}?desplazamiento=100000", self.t_a, crudo=datos[100_000:])
        self.assertEqual(self.http("PUT", f"/v1/cargas/{c}?desplazamiento=0", self.t_b, crudo=b"x")[0], 404)   # otra credencial no la ve
        extra = [json.loads(self.http("POST", "/v1/cargas", self.t_a, {"total": 10})[1]) for _ in range(6)]
        self.assertTrue(any("error" in x for x in extra))                                           # tope de cargas abiertas
        self.assertEqual(self.http("POST", f"/v1/cargas/{c}/cerrar", self.t_a, {"sha256": "0" * 64, "titulo": "g", "tipo": "documento", "clasificacion": "sintetico", "nombre": "g.txt"})[0], 409)
        e, b, _ = self.http("POST", f"/v1/cargas/{c}/cerrar", self.t_a, {"sha256": h, "titulo": "Grande", "tipo": "documento", "clasificacion": "sintetico", "nombre": "g.txt"})
        self.assertEqual((e, json.loads(b)["hash"]), (201, h))

    def test_07_token_revocado(self):
        ids = json.loads(self.g("tokens").stdout)
        tid = [t["id"] for t in ids if t["proyecto"] == "alfa" and t["permisos"] == ["leer"]][0]
        self.assertEqual(self.http("GET", "/v1/salud", self.t_lectura)[0], 200)
        self.g("revocar", tid)
        self.assertEqual(self.http("GET", "/v1/salud", self.t_lectura)[0], 401)
        self.assertNotIn("hash", json.dumps(ids))

    def test_08_caida_de_ollama_no_tumba_el_repositorio(self):
        self.assertIn("no disponible", json.loads(self.http("GET", "/v1/salud", self.t_a)[1])["ollama"])
        t = json.loads(self.http("POST", "/v1/analisis", self.t_a, {"documento": self.doc, "tarea": "resumir"})[1])
        for _ in range(60):
            r = json.loads(self.http("GET", f"/v1/analisis/{t['trabajo']}", self.t_a)[1])
            if r["estado"] not in ("en_cola", "en_curso"):
                break
            time.sleep(0.25)
        self.assertEqual(r["estado"], "no_disponible"); self.assertIn("Claude", r["resultado"]["alternativa"])
        self.assertEqual(self.http("GET", f"/v1/documentos/{self.doc}", self.t_a)[0], 200)          # lectura sigue operativa
        self.assertEqual(self.http("GET", f"/v1/analisis/{t['trabajo']}", self.t_b)[0], 404)
        srv = HTTPServer(("127.0.0.1", self.p_ollama), OllamaFalso); threading.Thread(target=srv.serve_forever, daemon=True).start()
        t = json.loads(self.http("POST", "/v1/analisis", self.t_a, {"documento": self.doc, "tarea": "resumir"})[1])
        for _ in range(60):
            r = json.loads(self.http("GET", f"/v1/analisis/{t['trabajo']}", self.t_a)[1])
            if r["estado"] == "listo":
                break
            time.sleep(0.25)
        srv.shutdown()
        self.assertEqual(r["resultado"]["salida"]["resumen"], "resumen ficticio")
        self.assertTrue(json.loads(self.http("POST", "/v1/analisis", self.t_a, {"documento": self.doc, "tarea": "resumir"})[1])["duplicado"])

    def test_09_falta_de_espacio_simulada(self):
        self.arrancar(ESTUDIO_SIMULAR_DISCO_LLENO="1")
        e, b, _ = self.alta(self.t_a, "no cabe", titulo="Sin espacio")
        self.assertEqual(e, 507)
        self.assertEqual(json.loads(self.http("GET", "/v1/buscar?q=cabe", self.t_a)[1])["resultados"], [])
        self.assertEqual(self.http("GET", f"/v1/documentos/{self.doc}", self.t_a)[0], 200)          # leer sigue funcionando
        self.arrancar()

    def test_10_respaldo_cifrado_y_restauracion_en_directorio_vacio(self):
        tmp = Path(tempfile.mkdtemp(prefix="eia-resp-")); self.addCleanup(shutil.rmtree, tmp, True)
        clave = tmp / "clave.txt"; clave.write_text("frase-ficticia-de-prueba\n"); os.chmod(clave, 0o600)
        r = json.loads(self.g("respaldar", "--destino", str(tmp / "copias"), "--clave", str(clave)).stdout)
        cifrado = Path(r["copia"]).read_bytes()
        self.assertNotIn(b"presupuesto", cifrado); self.assertNotIn(b"catalogo.sqlite", cifrado)
        v = json.loads(subprocess.run([sys.executable, str(APP / "gestion.py"), "restaurar", "--copia", r["copia"], "--destino", str(tmp / "rest"), "--clave", str(clave)],
                                      capture_output=True, text=True, check=True).stdout)
        self.assertTrue(v["integro"]); self.assertGreaterEqual(v["objetos"], 3)
        # el servidor arranca sobre los datos restaurados y sirve el mismo contenido con el mismo hash
        orig = self.http("GET", f"/v1/documentos/{self.doc}/contenido?version=1", self.t_a)[1]
        self.arrancar(ESTUDIO_DATOS=str(tmp / "rest" / "datos"))
        self.assertEqual(self.http("GET", f"/v1/documentos/{self.doc}/contenido?version=1", self.t_a)[1], orig)
        self.arrancar()
        mala = tmp / "mala.txt"; mala.write_text("otra\n")
        self.assertNotEqual(subprocess.run([sys.executable, str(APP / "gestion.py"), "restaurar", "--copia", r["copia"], "--destino", str(tmp / "r2"), "--clave", str(mala)],
                                           capture_output=True).returncode, 0)
        self.assertNotEqual(subprocess.run([sys.executable, str(APP / "gestion.py"), "restaurar", "--copia", r["copia"], "--destino", str(tmp / "rest"), "--clave", str(clave)],
                                           capture_output=True).returncode, 0)                      # nunca sobre datos existentes

    def test_11_solo_loopback_y_permisos_de_disco(self):
        self.assertEqual(oct(Path(self.datos).stat().st_mode & 0o777), "0o700")
        self.assertEqual(oct((Path(self.datos) / "registro.json").stat().st_mode & 0o777), "0o600")
        reg = (Path(self.datos) / "registro.json").read_text()
        for t in (self.t_a, self.t_b, self.t_usuario):
            self.assertNotIn(t, reg)                                                                # solo se guarda el hash
        carpetas = [p.name for p in (Path(self.datos) / "proyectos").iterdir()]
        self.assertTrue(all(len(c.split("-")[-1]) == 16 for c in carpetas))                         # nombres no predecibles
        try:                                                                                        # no escucha en la IP externa
            ip = socket.gethostbyname(socket.gethostname())
        except OSError:
            ip = "127.0.0.1"
        if not ip.startswith("127."):
            with self.assertRaises(OSError):
                socket.create_connection((ip, self.puerto), 1).close()

if __name__ == "__main__":
    unittest.main()
