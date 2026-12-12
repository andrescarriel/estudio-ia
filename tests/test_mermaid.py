"""Prueba para la función mermaid de calidad."""
import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from estudio_ia import calidad


class TestMermaid(unittest.TestCase):
    def test_mermaid_dos_pasos(self):
        mapa = {
            "pasos": [
                {"nombre": "Paso uno", "responsable": "Ana"},
                {"nombre": "Paso dos", "responsable": "Beto"},
            ],
            "excepciones": [],
            "controles": [],
            "kpi": [],
        }
        salida = calidad.mermaid(mapa)
        self.assertTrue(salida.startswith("flowchart TD"))
        self.assertIn("Paso uno", salida)
        self.assertIn("Paso dos", salida)


if __name__ == "__main__":
    unittest.main()