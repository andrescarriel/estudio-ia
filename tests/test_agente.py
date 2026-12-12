"""Pruebas del agente con Nemotron Ultra (OpenCode). Sin red: un OpenCode simulado edita la copia."""
import json, os, stat, subprocess, tempfile, shutil, time, unittest
from pathlib import Path
from test_estudio import Base, politica, registro   # noqa: E402
from estudio_ia import agente

FALSO = r'''#!/usr/bin/env python3
import json, os, sys, time
modo = os.environ.get("AGENTE_FALSO", "edita")
cwd = os.getcwd()
ev = lambda **x: print(json.dumps(x), flush=True)
ev(type="step_start", part={"type": "step-start"})
if modo == "lento":
    time.sleep(30)
if modo in ("edita", "vedada"):
    with open(os.path.join(cwd, "calc.py"), "a") as f:
        f.write("# arreglado\n")
    ev(type="tool_use", part={"tool": "edit", "state": {"status": "completed", "input": {"filePath": os.path.join(cwd, "calc.py")}}})
if modo == "vedada":
    with open(os.path.join(cwd, ".estudio-ia", "proyecto.json"), "a") as f:
        f.write(" ")
if modo == "fuera":
    destino = os.environ["AGENTE_FALSO_DESTINO"]
    with open(destino, "a") as f:
        f.write("# fuera\n")
    ev(type="tool_use", part={"tool": "edit", "state": {"status": "completed", "input": {"filePath": destino}}})
if modo == "entorno":
    with open(os.path.join(cwd, "entorno.txt"), "w") as f:
        f.write("\n".join(sorted(os.environ)))
ev(type="step_finish", part={"tokens": {"input": 1000, "output": 50, "reasoning": 5}})
ev(type="text", part={"type": "text", "text": "Hecho: calc.py corregido."})
'''


class Agente(Base):
    destinos = {"agente_ultra": "vivo"}

    def setUp(self):
        super().setUp()
        self.proyecto("demo-a", self.dir, self.destinos, clasificacion_por_defecto="sintetico")
        self.cache = Path(tempfile.mkdtemp(prefix="eia-cache-"))
        self.addCleanup(shutil.rmtree, self.cache, True)
        os.environ["ESTUDIO_IA_CACHE"] = str(self.cache)
        self.addCleanup(os.environ.pop, "ESTUDIO_IA_CACHE", None)
        b = self.cache / "opencode" / agente.VERSION_OPENCODE / "node_modules" / ".bin" / "opencode"
        b.parent.mkdir(parents=True)
        b.write_text(FALSO); b.chmod(b.stat().st_mode | stat.S_IEXEC)
        g = lambda *a: subprocess.run(["git", *a], cwd=self.dir, capture_output=True, check=True)
        g("init", "-q"); g("config", "user.email", "t@t"); g("config", "user.name", "t")
        (self.dir / "calc.py").write_text("def f():\n    return 1\n")
        g("add", "-A"); g("commit", "-q", "-m", "base")
        self.modo("edita")

    def modo(self, m):
        os.environ["AGENTE_FALSO"] = m
        self.addCleanup(os.environ.pop, "AGENTE_FALSO", None)

    def lanzar(self, **kw):
        return agente.ejecutar("Corrige calc.py para que pasen las pruebas sintéticas.", raiz=self.dir, **kw)

    def test_resuelve_en_la_copia_y_no_toca_el_repositorio_hasta_aplicar(self):
        r = self.lanzar()
        self.assertEqual(r["estado"], "listo")
        self.assertEqual([a["ruta"] for a in r["archivos"]], ["calc.py"])
        self.assertNotIn("arreglado", (self.dir / "calc.py").read_text())        # el repositorio real sigue igual
        self.assertEqual(r["uso"]["entrada"], 1000)
        a = agente.aplicar(r["trabajo"], raiz=self.dir)
        self.assertEqual(a["estado"], "aplicado")
        self.assertIn("arreglado", (self.dir / "calc.py").read_text())
        self.assertFalse((self.cache / "copias" / r["trabajo"]).exists())          # la copia se retira
        fila = registro.leer(self.dir)[-1]
        self.assertEqual((fila["operacion"], fila["proveedor"], fila["costo"]), ("agente", "nvidia", "cuota_incluida"))

    def test_cambios_sin_confirmar_y_archivos_nuevos_entran_en_la_base(self):
        (self.dir / "calc.py").write_text("def f():\n    return 2\n")             # cambio local sin commit
        (self.dir / "nuevo.py").write_text("x = 1\n")                             # archivo nuevo sin seguimiento
        r = self.lanzar()
        p = agente.ver(r["trabajo"], raiz=self.dir, parche=True)["parche"]
        self.assertIn("+# arreglado", p); self.assertNotIn("nuevo.py", p); self.assertNotIn("return 2", p.split("@@")[0])
        agente.aplicar(r["trabajo"], raiz=self.dir)
        self.assertEqual((self.dir / "calc.py").read_text(), "def f():\n    return 2\n# arreglado\n")

    def test_desactivado_o_simulacion_no_lanza(self):
        self.proyecto("demo-a", self.dir, {"agente_ultra": "desactivado"}, clasificacion_por_defecto="sintetico")
        with self.assertRaises(politica.Denegado):
            self.lanzar()
        self.proyecto("demo-a", self.dir, {"agente_ultra": "simulacion"}, clasificacion_por_defecto="sintetico")
        self.assertFalse(self.lanzar()["enviado"])
        self.assertFalse((self.cache / "copias").exists())

    def test_datos_internos_solo_si_el_proyecto_lo_autoriza(self):
        self.proyecto("demo-a", self.dir, {"agente_ultra": "vivo"}, clasificacion_por_defecto="interno")
        with self.assertRaises(politica.Denegado):
            self.lanzar()
        self.proyecto("demo-a", self.dir, {"agente_ultra": "vivo"}, clasificacion_por_defecto="interno",
                      agente={"clasificacion_maxima": "interno"})
        self.assertEqual(self.lanzar()["estado"], "listo")
        with self.assertRaises(politica.Denegado):
            self.lanzar(clasificacion="confidencial")

    def test_editar_la_politica_no_entra_en_el_parche(self):
        self.modo("vedada")
        r = self.lanzar()
        self.assertEqual(r["rutas_vedadas_descartadas"], [".estudio-ia/proyecto.json"])
        self.assertNotIn(".estudio-ia", agente.ver(r["trabajo"], raiz=self.dir, parche=True)["parche"])

    def test_salir_de_la_copia_se_detecta_y_no_se_puede_aplicar(self):
        fuera = self.dir / "calc.py"
        self.modo("fuera"); os.environ["AGENTE_FALSO_DESTINO"] = str(fuera)
        self.addCleanup(os.environ.pop, "AGENTE_FALSO_DESTINO", None)
        r = self.lanzar()
        self.assertEqual(r["estado"], "salio_de_la_copia"); self.assertIn(str(fuera), r["fuera_de_la_copia"])
        with self.assertRaises(politica.Denegado):
            agente.aplicar(r["trabajo"], raiz=self.dir)

    def test_tiempo_limite(self):
        self.modo("lento")
        r = self.lanzar(timeout_s=1)
        self.assertEqual(r["estado"], "tiempo_agotado")

    def test_maximo_dos_a_la_vez(self):
        for i in range(2):
            d = agente._dir(self.dir) / f"00000000000{i}"
            d.mkdir()
            (d / "estado.json").write_text(json.dumps({"id": f"00000000000{i}", "estado": "en_curso", "pid": os.getpid()}))
        with self.assertRaises(politica.Denegado):
            self.lanzar()

    def test_el_agente_no_hereda_secretos_ni_puede_delegar(self):
        os.environ["NVIDIA_API_KEY"] = "falso-no-se-usa"; self.addCleanup(os.environ.pop, "NVIDIA_API_KEY", None)
        self.modo("entorno")
        r = self.lanzar()
        p = agente.ver(r["trabajo"], raiz=self.dir, parche=True)["parche"]
        self.assertNotIn("NVIDIA_API_KEY", p); self.assertIn("XDG_CONFIG_HOME", p)
        c = agente._config("m", [])
        self.assertEqual(c["permission"]["task"], "deny"); self.assertEqual(c["permission"]["webfetch"], "deny")
        self.assertNotIn("apiKey", json.dumps(c))
        self.assertEqual(list(c["permission"]["bash"].items())[-1][1], "deny")   # las vedadas van al final

    def test_comandos_peligrosos_no_se_admiten(self):
        for malo in ("curl *", "python3 x.py; rm -rf /", "*", "ssh host"):
            with self.assertRaises(politica.Denegado):
                self.lanzar(permitir=[malo])

    def test_en_segundo_plano_termina_sola(self):
        r = self.lanzar(fondo=True)
        self.assertEqual(r["estado"], "en_curso")
        for _ in range(100):
            if agente.ver(r["trabajo"], raiz=self.dir)["estado"] != "en_curso":
                break
            time.sleep(0.1)
        self.assertEqual(agente.ver(r["trabajo"], raiz=self.dir)["estado"], "listo")


if __name__ == "__main__":
    unittest.main()
