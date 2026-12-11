#!/usr/bin/env bash
# Genera dist/estudio-ia.zip (plugin: un único manifiesto, sin secretos, documentos, entornos ni resultados)
# y dist/estudio-ia-servidor.tar.gz (paquete de despliegue: servidor propio y ejecutor en la nube), con sus SHA-256. Repetible.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -W ignore -m unittest discover -s tests >/dev/null 2>&1 || { echo "las pruebas fallan: no se empaqueta"; exit 1; }
rm -rf dist && mkdir -p dist
T="$(mktemp -d)"; P="$T/estudio-ia"; mkdir -p "$P"
cp -r .claude-plugin agents skills scripts referencia README.md "$P"/
[ ! -e "$P/bin" ] || { echo "claude.ai rechaza plugins con bin/"; exit 1; }
find "$P" -name __pycache__ -prune -exec rm -rf {} + ; find "$P" -name '*.pyc' -delete
[ "$(find "$P" -name plugin.json | wc -l)" = 1 ] || { echo "debe haber un único manifiesto"; exit 1; }
if grep -rIlE 'nvapi-[A-Za-z0-9_-]{10,}|hf_[A-Za-z0-9]{20,}|eia_[A-Za-z0-9_-]{30,}|BEGIN [A-Z ]*PRIVATE KEY' "$P"; then echo "posible secreto: no se empaqueta"; exit 1; fi
find "$P" -exec touch -t 202601010000 {} +
(cd "$T" && find estudio-ia -type f | LC_ALL=C sort | zip -q -X ../estudio-ia.zip -@) && mv "$T/../estudio-ia.zip" dist/
tar --sort=name --mtime='2026-01-01' --owner=0 --group=0 --numeric-owner -czf dist/estudio-ia-servidor.tar.gz --exclude=__pycache__ --exclude=pruebas --exclude=node_modules servidor nube
(cd dist && sha256sum estudio-ia.zip > estudio-ia.zip.sha256 && sha256sum estudio-ia-servidor.tar.gz > estudio-ia-servidor.tar.gz.sha256)
rm -rf "$T"; ls -l dist; unzip -l dist/estudio-ia.zip | tail -1
