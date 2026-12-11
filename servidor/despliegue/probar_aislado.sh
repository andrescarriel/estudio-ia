#!/usr/bin/env bash
# SE EJECUTA EN: la VM, con sudo, DESPUÉS de instalar_ollama.sh. PREPARADO SIN PROBAR en una VM real.
# Demuestra que el modelo corre con pesos locales: bloquea la red externa del proceso de inferencia,
# pide una respuesta y mide. Al terminar retira el bloqueo. No instala ni descarga nada.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "ejecuta con sudo"; exit 1; }
MODELO="${1:-nemotron-3-nano:4b}"
D=/etc/systemd/system/ollama.service.d; F="$D/zz-prueba-aislada.conf"
quitar() { rm -f "$F"; systemctl daemon-reload; systemctl restart ollama; echo "bloqueo de prueba retirado"; }
trap quitar EXIT
ollama list | grep -q "^${MODELO%%:*}" || { echo "el modelo $MODELO no está descargado: no se prueba"; trap - EXIT; exit 1; }
mkdir -p "$D"
printf '[Service]\nIPAddressDeny=any\nIPAddressAllow=localhost\n' > "$F"      # el proceso solo puede hablar con loopback
systemctl daemon-reload && systemctl restart ollama && sleep 3
echo "== red externa del proceso de inferencia: bloqueada (IPAddressDeny=any) =="
T0=$(date +%s.%N)
R=$(curl -sS -m 600 http://127.0.0.1:11434/api/chat -d "{\"model\":\"$MODELO\",\"stream\":false,\"think\":false,\"options\":{\"num_predict\":60,\"temperature\":0},\"messages\":[{\"role\":\"user\",\"content\":\"Responde solo con el número: 12 por 20.\"}]}")
T1=$(date +%s.%N)
echo "$R" | python3 -c "import json,sys; d=json.load(sys.stdin); print('respuesta:', d['message']['content'].strip()[:80]); print('tokens generados:', d.get('eval_count'), '| ns de evaluación:', d.get('eval_duration'))"
echo "duración total: $(python3 -c "print(round($T1-$T0,1))") s"
PID=$(systemctl show -p MainPID --value ollama)
echo "memoria del servicio (cgroup): $(systemctl show -p MemoryCurrent --value ollama | awk '{printf "%.0f MB", $1/1048576}')"
echo "CPU acumulada del servicio: $(systemctl show -p CPUUsageNSec --value ollama | awk '{printf "%.1f s", $1/1e9}')"
echo "disco de modelos: $(du -sh /usr/share/ollama/.ollama/models 2>/dev/null | cut -f1)"
echo "Si hubo respuesta con la red externa bloqueada, la inferencia es local. Comparte estas líneas con Claude."
