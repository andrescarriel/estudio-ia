#!/usr/bin/env python3
"""Alternativa cuando la cuenta no carga el plugin: copia los MISMOS agentes, skills y adaptadores al repositorio
del proyecto, bajo .claude/. No actives las dos rutas a la vez: si el plugin está cargado, usa --quitar.

  python3 herramientas/instalar_en_proyecto.py /ruta/al/repo            instala o actualiza
  python3 herramientas/instalar_en_proyecto.py /ruta/al/repo --quitar   revierte (no toca .estudio-ia/)
"""
from __future__ import annotations
import json, shutil, sys
from pathlib import Path

ORIGEN = Path(__file__).resolve().parents[1]
RAIZ_PROYECTO = ".claude/estudio-ia"
MARCA = ".claude/estudio-ia/INSTALADO.json"


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__); return 2
    repo = Path(sys.argv[1]).resolve()
    if not (repo / ".git").exists():
        print("el destino no es un repositorio git"); return 1
    marca = repo / MARCA
    previos = json.loads(marca.read_text())["archivos"] if marca.exists() else []
    for rel in previos:                                   # limpia solo lo que este instalador puso
        f = repo / rel
        if f.is_file():
            f.unlink()
    if "--quitar" in sys.argv:
        shutil.rmtree(repo / RAIZ_PROYECTO, ignore_errors=True)
        for d in [repo / ".claude/skills" / s.name for s in (ORIGEN / "skills").iterdir()]:
            if d.is_dir() and not any(d.iterdir()):
                d.rmdir()
        print("alternativa de proyecto retirada"); return 0
    puestos = []

    def copiar(src: Path, rel: str, texto: bool = False) -> None:
        dst = repo / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        if texto:   # rutas portables: en el proyecto los adaptadores viven en .claude/estudio-ia
            t = src.read_text(encoding="utf-8").replace("${CLAUDE_PLUGIN_ROOT}", RAIZ_PROYECTO)
            t = t.replace("La herramienta es `estudio` (está en el PATH cuando el plugin está cargado; si no, usa",
                          "La herramienta es `.claude/estudio-ia/bin/estudio` desde la raíz del repositorio (alias `estudio`;")
            t = t.replace("Bash(estudio ", "Bash(.claude/estudio-ia/bin/estudio ")
            t = t.replace("\nestudio ", "\n.claude/estudio-ia/bin/estudio ").replace("`estudio ", "`.claude/estudio-ia/bin/estudio ")
            t = t.replace("   estudio ", "   .claude/estudio-ia/bin/estudio ").replace("  estudio ", "  .claude/estudio-ia/bin/estudio ")
            dst.write_text(t, encoding="utf-8")
        else:
            shutil.copy2(src, dst)
        puestos.append(rel)

    for a in sorted((ORIGEN / "agents").glob("*.md")):
        copiar(a, f".claude/agents/{a.name}", True)
    for s in sorted((ORIGEN / "skills").iterdir()):
        copiar(s / "SKILL.md", f".claude/skills/{s.name}/SKILL.md", True)
    copiar(ORIGEN / "referencia/reglas.md", f"{RAIZ_PROYECTO}/referencia/reglas.md", True)
    copiar(ORIGEN / "bin/estudio", f"{RAIZ_PROYECTO}/bin/estudio")
    for f in sorted((ORIGEN / "scripts").rglob("*.py")):
        copiar(f, f"{RAIZ_PROYECTO}/scripts/{f.relative_to(ORIGEN / 'scripts')}")
    version = json.loads((ORIGEN / ".claude-plugin/plugin.json").read_text())["version"]
    marca.write_text(json.dumps({"version": version, "archivos": puestos + [MARCA]}, indent=1))
    print(f"estudio-ia {version} instalado en {repo}/.claude ({len(puestos)} archivos).")
    print("Siguiente: .claude/estudio-ia/bin/estudio proyecto iniciar <id>  (todas las salidas quedan desactivadas)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
