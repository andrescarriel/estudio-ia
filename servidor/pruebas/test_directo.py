"""Trabajos directos en un servidor SIMULADO en loopback: sin Claude, sin Anthropic, con datos inventados."""
import json, os, shutil, socket, subprocess, sys, tempfile, threading, time, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
APP, DIRECTO = RAIZ / "app", RAIZ / "directo.py"
MUERTO = "http://127.0.0.1:9"                       # proxy inexistente: cualquier salida fuera de loopback fallaría


def puerto_libre():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


class Ollama(BaseHTTPRequestHandler):
    inferencias, demora = 0, 0.0
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Length", "2"); self.end_headers(); self.wfile.write(b"{}")
    def do_POST(self):
        self.rfile.read(int(self.headers["Content-Length"]))
        type(self).inferencias += 1
        time.sleep(type(self).demora)
        b = json.dumps({"message": {"content": json.dumps({"resumen": "resumen ficticio"})}}).encode()
        try:
            self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
        except OSError:
            pass                                    # el servidor se reinició a mitad de la inferencia (prueba 4)


class Directo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.datos = tempfile.mkdtemp(prefix="eia-dir-")
        cls.puerto, po = puerto_libre(), puerto_libre()
        cls.ollama = ThreadingHTTPServer(("127.0.0.1", po), Ollama)
        threading.Thread(target=cls.ollama.serve_forever, daemon=True).start()
        bloqueo = {"HTTPS_PROXY": MUERTO, "HTTP_PROXY": MUERTO, "https_proxy": MUERTO, "http_proxy": MUERTO,
                   "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1", "ANTHROPIC_API_KEY": "", "ANTHROPIC_BASE_URL": MUERTO}
        cls.env = {**os.environ, **bloqueo, "ESTUDIO_DATOS": cls.datos, "ESTUDIO_PUERTO": str(cls.puerto), "ESTUDIO_MIN_LIBRE_MB": "1",
                   "ESTUDIO_OLLAMA": f"http://127.0.0.1:{po}", "ESTUDIO_TIMEOUT_MODELO": "10", "ESTUDIO_PAUSA_COLA": "0.1"}
        g = lambda *a: subprocess.run([sys.executable, str(APP / "gestion.py"), "--datos", cls.datos, *a], capture_output=True, text=True, check=True).stdout.strip()
        g("proyecto", "alfa"); g("proyecto", "beta")
        cls.tok = {}
        for p in ("alfa", "beta"):
            f = Path(cls.datos) / f"tok-{p}"; f.write_text(g("token", p, "--rol", "agente")); f.chmod(0o600); cls.tok[p] = str(f)
        (Path(cls.datos) / "nota.txt").write_text("Nota ficticia: el comité acordó revisar el piloto en enero.")
        (Path(cls.datos) / "otra.txt").write_text("Otra nota ficticia distinta.")
        cls.proc = None
        cls.arrancar()

    @classmethod
    def arrancar(cls):
        if cls.proc:
            cls.proc.terminate(); cls.proc.wait(10)
        cls.proc = subprocess.Popen([sys.executable, str(APP / "servidor.py")], env=cls.env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", cls.puerto), 0.2).close(); return
            except OSError:
                time.sleep(0.1)
        raise RuntimeError("el servidor no arrancó")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate(); cls.proc.wait(10); cls.ollama.shutdown(); shutil.rmtree(cls.datos, True)

    def cli(self, proyecto, *a):
        r = subprocess.run([sys.executable, str(DIRECTO), "--url", f"http://127.0.0.1:{self.puerto}", "--token-archivo", self.tok[proyecto], *a],
                           capture_output=True, text=True, env=self.env, timeout=60)
        self.assertNotIn(Path(self.tok[proyecto]).read_text(), r.stdout + r.stderr)      # la credencial nunca se imprime
        return json.loads(r.stdout)

    def enviar(self, *a):
        return self.cli("alfa", *("enviar", "--clasificacion", "sintetico"), *a)

    def nota(self, nombre="nota.txt"):
        return str(Path(self.datos) / nombre)

    def test_1_termina_sin_claude_y_queda_pendiente_de_revision(self):
        Ollama.demora = 0
        r = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0001")
        fin = self.cli("alfa", "esperar", r["trabajo"], "--segundos", "30")
        self.assertEqual(fin["estado"], "listo"); self.assertEqual(fin["revision"], "pendiente")
        self.assertEqual(fin["resultado"]["salida"]["resumen"], "resumen ficticio"); self.assertIn("SIN revisar", fin["aviso"])
        for f in (DIRECTO, APP / "servidor.py", APP / "nucleo.py"):               # ni una referencia a Anthropic en el modo directo
            self.assertFalse("anthropic" in f.read_text(encoding="utf-8").lower(), f.name)

    def test_2_reenvio_devuelve_el_mismo_trabajo_y_otro_proyecto_no_lo_lee(self):
        Ollama.demora = 0
        antes = Ollama.inferencias
        a = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0002")
        b = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0002")
        self.assertEqual(a["trabajo"], b["trabajo"]); self.assertTrue(b["duplicado"])
        self.assertEqual(self.cli("alfa", "esperar", a["trabajo"], "--segundos", "30")["estado"], "listo")
        self.assertEqual(Ollama.inferencias - antes, 1)                              # se procesó una sola vez
        self.assertEqual(self.enviar("--tarea", "resumir", "--archivo", self.nota("otra.txt"), "--cliente-id", "directo-0002")["error"], 409)
        self.assertEqual(self.cli("beta", "ver", a["trabajo"])["error"], 404)        # aislamiento por credencial
        self.assertEqual(self.cli("beta", "cancelar", a["trabajo"])["error"], 404)

    def test_3_cancelar_en_curso_descarta_el_resultado(self):
        Ollama.demora = 1.5
        a = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0003")
        b = self.enviar("--tarea", "clasificar", "--archivo", self.nota(), "--cliente-id", "directo-0004")
        time.sleep(0.6)
        self.assertEqual(self.cli("alfa", "cancelar", b["trabajo"])["estado"], "cancelado")       # aún en cola: no se ejecuta
        c = self.cli("alfa", "cancelar", a["trabajo"])
        self.assertEqual(c["estado"], "cancelando"); self.assertIn("no se puede detener", c["aviso"])
        fin = self.cli("alfa", "esperar", a["trabajo"], "--segundos", "30")
        self.assertEqual(fin["estado"], "cancelado"); self.assertIsNone(fin["resultado"])
        Ollama.demora = 0

    def test_4_sobrevive_al_reinicio_y_se_recupera_con_el_identificador(self):
        Ollama.demora = 1.0
        a = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0005")
        time.sleep(0.4)
        self.arrancar()                                                              # cae el servidor a mitad del trabajo
        Ollama.demora = 0
        fin = self.cli("alfa", "esperar", a["trabajo"], "--segundos", "30")
        self.assertEqual(fin["estado"], "listo"); self.assertEqual(fin["intentos"], 2)
        self.assertEqual(self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0005")["trabajo"], a["trabajo"])


    def test_5_respuesta_vacia_no_es_exito_y_no_sigue_redirecciones(self):
        Ollama.demora, vacio = 0, Ollama.do_POST

        def post_vacio(h):
            h.rfile.read(int(h.headers["Content-Length"]))
            b = json.dumps({"message": {"content": "   "}}).encode()
            h.send_response(200); h.send_header("Content-Length", str(len(b))); h.end_headers(); h.wfile.write(b)
        Ollama.do_POST = post_vacio
        try:
            a = self.enviar("--tarea", "resumir", "--archivo", self.nota(), "--cliente-id", "directo-0006")
            self.assertEqual(self.cli("alfa", "esperar", a["trabajo"], "--segundos", "30")["estado"], "fallido")
        finally:
            Ollama.do_POST = vacio
        self.assertIn("_SinRedireccion", DIRECTO.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
