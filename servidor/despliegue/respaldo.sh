#!/usr/bin/env bash
# Copia cifrada diaria (AES-256). Se ejecuta EN LA VM. La frase de cifrado vive en /etc/estudio-ia/respaldo.clave (0600)
# y debe guardarse TAMBIÉN fuera de la VM (gestor de contraseñas); sin ella la copia no se puede abrir.
#   sudo bash respaldo.sh --preparar        crea la frase y el temporizador diario (copias locales en /var/backups/estudio-ia)
#   sudo bash respaldo.sh --ahora           hace una copia ya y prueba su restauración en un directorio vacío
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "ejecuta con sudo"; exit 1; }
CLAVE=/etc/estudio-ia/respaldo.clave; DEST=/var/backups/estudio-ia; DATOS="${ESTUDIO_DATOS:-/var/lib/estudio-ia}"
case "${1:-}" in
--preparar)
  install -d -m 700 /etc/estudio-ia "$DEST"
  [ -f "$CLAVE" ] || { head -c 32 /dev/urandom | base64 > "$CLAVE"; chmod 600 "$CLAVE"; echo "Frase creada en $CLAVE. Guárdala fuera de la VM: sudo cat $CLAVE (no la pegues en el chat)."; }
  printf '[Unit]\nDescription=Copia cifrada de estudio-ia\n[Service]\nType=oneshot\nExecStart=/bin/bash /opt/estudio-ia/respaldo.sh --ahora\n' > /etc/systemd/system/estudio-ia-respaldo.service
  printf '[Unit]\nDescription=Copia diaria de estudio-ia\n[Timer]\nOnCalendar=daily\nPersistent=true\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/estudio-ia-respaldo.timer
  install -m 755 "$0" /opt/estudio-ia/respaldo.sh
  systemctl daemon-reload && systemctl enable --now estudio-ia-respaldo.timer >/dev/null && echo "temporizador diario activo";;
--ahora)
  python3 /opt/estudio-ia/gestion.py --datos "$DATOS" respaldar --destino "$DEST" --clave "$CLAVE"
  ULT="$(ls -t "$DEST"/*.gpg | head -1)"; T="$(mktemp -d)"
  if python3 /opt/estudio-ia/gestion.py restaurar --copia "$ULT" --destino "$T/r" --clave "$CLAVE"; then echo "restauración de prueba: correcta"; else echo "RESTAURACIÓN DE PRUEBA FALLIDA: no confíes en esta copia"; rm -rf "$T"; exit 1; fi
  rm -rf "$T"; ls -t "$DEST"/*.gpg | tail -n +8 | xargs -r rm -f          # conserva 7 copias
  # Copia fuera de la VM (opcional, 20 GB gratis en Object Storage de Oracle): descomenta tras crear un bucket privado.
  # oci os object put --auth instance_principal -bn estudio-ia-copias --file "$ULT" --no-overwrite
  ;;
*) sed -n 2,6p "$0"; exit 2;;
esac
