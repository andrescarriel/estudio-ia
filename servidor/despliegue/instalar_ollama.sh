#!/usr/bin/env bash
# Opcional. Nemotron pequeño en CPU, solo en loopback. Se ejecuta EN LA VM con sudo.
#   sudo bash instalar_ollama.sh --comprobar | --instalar
set -euo pipefail
MODELO="nemotron-3-nano:4b"
ARQ="$(uname -m)"; case "$ARQ" in aarch64|arm64) ARQ=arm64;; x86_64|amd64) ARQ=amd64;; *) echo "arquitectura no soportada"; exit 1;; esac
RAM=$(free -m | awk '/Mem:/{print $2}'); LIBRE=$(df -m --output=avail /usr | tail -1 | tr -dc 0-9)
echo "arquitectura: $ARQ   RAM: ${RAM} MB   disco libre: ${LIBRE} MB"
[ "$ARQ" = amd64 ] && (grep -qm1 avx2 /proc/cpuinfo && echo "CPU con AVX2: sí" || echo "CPU con AVX2: no (será lento)")
[ "$ARQ" = arm64 ] && (grep -qm1 -E 'asimd' /proc/cpuinfo && echo "CPU con NEON/ASIMD: sí" || echo "CPU sin ASIMD")
[ "$RAM" -ge 7000 ] || { echo "Menos de 8 GB de RAM: no se instala el modelo. El servidor sigue como repositorio."; exit 0; }
[ "$LIBRE" -ge 8000 ] || { echo "Menos de 8 GB libres: no se instala."; exit 0; }
[ "${1:-}" = "--instalar" ] || { echo "Comprobación correcta. Para instalar: sudo bash $0 --instalar"; exit 0; }
[ "$(id -u)" = 0 ] || { echo "ejecuta con sudo"; exit 1; }
apt-get install -y -qq zstd curl >/dev/null
if ! command -v ollama >/dev/null; then                                             # artefacto oficial de la arquitectura real
  curl -fsSL "https://ollama.com/download/ollama-linux-${ARQ}.tar.zst" | tar --zstd -x -C /usr
fi
id ollama >/dev/null 2>&1 || useradd -r -s /bin/false -U -m -d /usr/share/ollama ollama
cat > /etc/systemd/system/ollama.service <<'UNIT'
[Unit]
Description=Ollama (solo loopback)
After=network-online.target
[Service]
ExecStart=/usr/bin/ollama serve
User=ollama
Group=ollama
Restart=always
RestartSec=3
Environment=OLLAMA_HOST=127.0.0.1:11434
Environment=OLLAMA_NO_CLOUD=1
Environment=OLLAMA_NUM_PARALLEL=1
Environment=OLLAMA_MAX_LOADED_MODELS=1
Environment=OLLAMA_CONTEXT_LENGTH=4096
Environment=OLLAMA_KEEP_ALIVE=10m
Environment=OLLAMA_MAX_QUEUE=8
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now ollama >/dev/null
sleep 3
ollama pull "$MODELO"
ollama show "$MODELO" | sed -n 1,25p
echo "Escucha (debe ser solo 127.0.0.1:11434):"; ss -ltnH | grep 11434 || true
IP="$(curl -fsS -m 5 https://api.ipify.org || true)"
[ -n "$IP" ] && (timeout 4 bash -c "</dev/tcp/$IP/11434" 2>/dev/null && echo "ALERTA: 11434 accesible por la IP pública" || echo "11434 no accesible por la IP pública: correcto")
echo "Siguiente: python3 /opt/estudio-ia/evaluar_nano.py"
