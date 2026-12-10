#!/usr/bin/env bash
# Instalador de estudio-ia (repositorio + pasarela HTTPS). Se ejecuta EN LA VM, con sudo, desde su consola.
# Un único script para ARM64 y x86_64. Idempotente. No formatea volúmenes ni reescribe el cortafuegos.
#   Comprobación sin cambios:  sudo bash instalar.sh --comprobar
#   Instalación:               sudo bash instalar.sh --instalar [--dominio memoria.midominio.com] [--datos /ruta/volumen]
set -euo pipefail
MODO="${1:-}"; shift || true
DOMINIO=""; DATOS="/var/lib/estudio-ia"
while [ $# -gt 0 ]; do case "$1" in
  --dominio) DOMINIO="$2"; shift 2;; --datos) DATOS="$2"; shift 2;; *) echo "opción desconocida: $1"; exit 2;; esac; done
AQUI="$(cd "$(dirname "$0")/.." && pwd)"
ARQ="$(uname -m)"; case "$ARQ" in aarch64|arm64) ARQ=arm64;; x86_64|amd64) ARQ=amd64;; *) echo "arquitectura no soportada: $ARQ"; exit 1;; esac

comprobar() {
  echo "== Comprobación (no cambia nada) =="
  echo "arquitectura: $ARQ"; . /etc/os-release; echo "sistema: $PRETTY_NAME"
  echo "memoria: $(free -m | awk '/Mem:/{print $2}') MB   cpus: $(nproc)"
  echo "disco en $(dirname "$DATOS"): $(df -h --output=avail "$(dirname "$DATOS")" | tail -1) libres"
  command -v python3 >/dev/null && python3 -c 'import sqlite3,sys;c=sqlite3.connect(":memory:");c.execute("create virtual table t using fts5(x)");print("python",sys.version.split()[0],"con FTS5: sí")' || echo "python3 con FTS5: NO"
  for b in caddy gpg ollama; do command -v $b >/dev/null && echo "$b: instalado" || echo "$b: no instalado"; done
  echo "puertos en escucha:"; (ss -ltnH 2>/dev/null || true) | awk '{print "  "$4}'
  echo "servicios previos: $(systemctl list-unit-files 2>/dev/null | grep -cE '^(caddy|nginx|apache2|estudio-ia)\.service' || true) (caddy/nginx/apache/estudio-ia)"
  [ -d "$DATOS" ] && echo "AVISO: $DATOS ya existe; se conservará tal cual." || echo "$DATOS: se creará"
  IP="$(curl -fsS -m 5 https://api.ipify.org 2>/dev/null || true)"; echo "IPv4 pública vista desde fuera: ${IP:-no detectada}"
}

[ "$MODO" = "--comprobar" ] && { comprobar; exit 0; }
[ "$MODO" = "--instalar" ] || { sed -n 2,6p "$0"; exit 2; }
[ "$(id -u)" = 0 ] || { echo "ejecuta con sudo"; exit 1; }
comprobar
if systemctl is-active --quiet nginx 2>/dev/null || systemctl is-active --quiet apache2 2>/dev/null; then
  echo "Hay otro servidor web activo en esta máquina. No se toca: integra la pasarela a mano (ver LEEME)."; exit 1; fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq python3 python3-pypdf gnupg curl ca-certificates unattended-upgrades debian-keyring debian-archive-keyring apt-transport-https >/dev/null
dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null 2>&1 || true        # actualizaciones de seguridad automáticas

id estudio >/dev/null 2>&1 || useradd --system --home-dir "$DATOS" --shell /usr/sbin/nologin estudio   # cuenta de servicio sin privilegios
install -d -o estudio -g estudio -m 700 "$DATOS"
install -d -o root -g root -m 755 /opt/estudio-ia
install -o root -g root -m 644 "$AQUI"/app/*.py /opt/estudio-ia/
echo "$(cat "$AQUI/VERSION" 2>/dev/null || echo desconocida)" > /opt/estudio-ia/VERSION

cat > /etc/systemd/system/estudio-ia.service <<UNIT
[Unit]
Description=estudio-ia: repositorio de conocimiento (solo loopback)
After=network-online.target
[Service]
User=estudio
Group=estudio
Environment=ESTUDIO_DATOS=$DATOS
Environment=ESTUDIO_PUERTO=8787
ExecStart=/usr/bin/python3 /opt/estudio-ia/servidor.py
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
ReadWritePaths=$DATOS
MemoryMax=1G
[Install]
WantedBy=multi-user.target
UNIT

if ! command -v caddy >/dev/null; then                                               # repositorio oficial de Caddy (arm64 y amd64)
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi
if [ -z "$DOMINIO" ]; then                                                           # sin dominio propio: nombre gratuito derivado de la IP
  IP="$(curl -fsS -m 10 https://api.ipify.org)"; DOMINIO="$(echo "$IP" | tr . -).sslip.io"
fi
if [ -f /etc/caddy/Caddyfile ] && ! grep -q "estudio-ia" /etc/caddy/Caddyfile; then
  if grep -qE '^[^#[:space:]].*\{' /etc/caddy/Caddyfile && ! grep -q "Refer to the Caddy docs" /etc/caddy/Caddyfile; then
    echo "Ya hay un Caddyfile con otros sitios. No se sobrescribe: añade a mano el bloque de servidor/LEEME.md."; exit 1; fi
  cp -n /etc/caddy/Caddyfile /etc/caddy/Caddyfile.previo
fi
cat > /etc/caddy/Caddyfile.nuevo <<CADDY
# estudio-ia: única puerta pública. TLS automático y renovación a cargo de Caddy.
$DOMINIO {
	encode zstd gzip
	request_body {
		max_size 45MB
	}
	header {
		Strict-Transport-Security "max-age=31536000"
		-Server
	}
	reverse_proxy 127.0.0.1:8787
	log {
		output file /var/log/caddy/estudio-ia.log {
			roll_size 20MiB
			roll_keep 5
		}
		format filter {
			wrap json
			fields {
				request>headers>Authorization delete
				request>headers>Cookie delete
			}
		}
	}
}
CADDY
caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile.nuevo >/dev/null 2>&1 || { echo "Caddyfile inválido: no se aplica"; rm -f /etc/caddy/Caddyfile.nuevo; exit 1; }
mv /etc/caddy/Caddyfile.nuevo /etc/caddy/Caddyfile

# Cortafuegos del sistema: solo se AÑADEN 80 y 443 si hay una regla REJECT (imágenes de Oracle). Nada se borra.
if iptables -S INPUT 2>/dev/null | grep -q -- "-j REJECT"; then
  for p in 80 443; do iptables -C INPUT -p tcp --dport $p -j ACCEPT 2>/dev/null || iptables -I INPUT "$(iptables -L INPUT --line-numbers | awk '/REJECT/{print $1; exit}')" -p tcp --dport $p -j ACCEPT; done
  command -v netfilter-persistent >/dev/null && netfilter-persistent save >/dev/null 2>&1 || true
fi

cat > /etc/cron.daily/estudio-ia-disco <<CRON
#!/bin/sh
# Aviso de disco: deja constancia en el diario del sistema si queda menos del 15 %.
u=\$(df --output=pcent "$DATOS" | tail -1 | tr -dc 0-9); [ "\$u" -ge 85 ] && logger -p user.warning -t estudio-ia "disco al \${u}%"
exit 0
CRON
chmod 755 /etc/cron.daily/estudio-ia-disco
mkdir -p /etc/systemd/journald.conf.d && printf '[Journal]\nSystemMaxUse=200M\n' > /etc/systemd/journald.conf.d/estudio-ia.conf

systemctl daemon-reload
systemctl enable estudio-ia >/dev/null
systemctl restart estudio-ia          # reinicia siempre: una actualización debe dejar corriendo el código nuevo
systemctl reload caddy 2>/dev/null || systemctl restart caddy
sleep 2
systemctl is-active --quiet estudio-ia && echo "servicio estudio-ia: activo" || { echo "servicio estudio-ia: FALLO"; journalctl -u estudio-ia -n 20 --no-pager; exit 1; }
echo
echo "Host público: $DOMINIO"
echo "Siguiente: sudo -u estudio python3 /opt/estudio-ia/gestion.py proyecto <id>   y   ... token <id> --rol agente"
echo "Comprobar TLS desde fuera:  curl -sS -o /dev/null -w '%{http_code}\n' https://$DOMINIO/v1/salud   (debe dar 401)"
