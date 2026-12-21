#!/bin/bash
# Anima los planos realistas con Wan 2.2 (imagen a video) a través de la compuerta del plugin. Uso: animar.sh <id> [...]
# Se ejecuta desde la raíz del repositorio. Se detiene en el primer plano que no quede "completo". SEM=<n> cambia la semilla.
# E-ap y 2C no pasan por Wan: se animan por código (encendido de lámpara y cambio suave de luz).
D=entregables/lum-reels-enero-9x16/realista
A="Locked static camera, no zoom, no camera movement. Realistic footage. "
Z=" Hands keep five fingers and a natural shape. No text appears anywhere. Everything else stays still."
declare -A M
M[1A]="One hand slowly drags the small metal tray with the paper bill toward the center of the table and stops."
M[1B]="The glowing white phone screen brightens and the hand picks that phone up from the table."
M[1C]="The hands gently clink the glasses together in a toast and hold them there."
M[1D]="The hand slowly moves the phone over the paper receipt and holds it steady above it, as if scanning."
M[1E]="The finger taps the white phone screen once and lifts away."
M[1F]="The phone screen glows brighter, lighting the hand; the thumb moves slightly."
M[E-ci]="One hand presses the wooden stamp down onto the folder and lifts it again; the other hand stays flat on the folder."
M[3A]="The hand slowly moves the magnifying glass down along the long paper receipt."
M[3B]="The hand slides the yellow highlighter along the paper, extending the yellow stripe."
M[3C]="The hand slowly brings the phone closer to the long paper receipt and holds it above it."
M[4A]="The hand slides the short paper slip away from the long paper receipt, separating them."
M[4B]="The hand lowers the phone slightly over the small paper slip and holds it steady."
M[4C]="The hand slides the small paper slip away to the right, out of frame; the long receipt stays in the center."
M[2A]="The shopping cart rolls forward slightly and stops; the groceries wobble a little."
M[2B]="A hand comes in from the right and sets one more silver can down on the wooden counter next to the others."
M[2D]="The hand lowers the bag of rice into the cloth tote bag and lets go."
M[5A]="The hand tilts the large teal box slightly forward on the shelf and holds it there. The box stays on the shelf. Behind it there are only more identical teal boxes."
for k in "$@"; do
  r=$(python3 scripts/estudio.py wan generar --clasificacion sintetico --imagen "$D/$k.png" --sin-personas-reales --duracion 2 --semilla ${SEM:-11} --timeout 500 --prompt "$A${M[$k]}$Z" 2>&1)
  e=$(echo "$r" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('estado') or ('denegado: '+str(d.get('motivo'))), '|', d.get('detalle',''), '|', d.get('archivo',''))" 2>/dev/null || echo "$r" | tail -3)
  echo "$k: $e"
  f=$(echo "$e" | awk -F'|' '{gsub(/ /,"",$3);print $3}')
  case "$e" in completo*) cp "$f" "$D/$k.mp4";; *) echo "DETENIDO en $k"; exit 0;; esac
done
