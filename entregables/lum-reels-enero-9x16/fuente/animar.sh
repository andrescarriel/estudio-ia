#!/bin/bash
# Anima planos con Wan 2.2 (imagen a video) a través de la compuerta del plugin. Uso: animar.sh <id> [...]
# Se ejecuta desde la raíz del repositorio. Se detiene en el primer plano que no quede "completo".
D=entregables/lum-reels-enero-9x16
A="Locked static camera, no zoom, no camera movement. "
Z=" Everything else stays still. No new particles, no foam, no smoke. Keep thick black ink outlines and flat colors."
declare -A M
M[1A]="The hand slides the paper bill slowly toward the center of the table and stops. The plates stay still."
M[1B]="The small astronaut mascot tilts the long paper receipt slightly back and forth, the yellow highlighted line pulses softly."
M[1C]="The small astronaut mascot waves its raised hand, the big phone's white screen glows softly brighter."
M[E-ci]="The small astronaut mascot with the detective hat closes the open folder on the desk with its hand and nods."
M[3A]="The hand moves one can in front of the scanner, the red scanner light blinks."
M[3B]="The woman slowly brings the long paper receipt closer to her face, looking confused, slight head tilt."
M[3C]="The small astronaut mascot lowers the magnifying glass down over the two yellow highlighted lines and stops there."
M[4A]="The man taps the phone screen with his finger and then lowers the phone."
M[4C]="The small astronaut mascot with the detective hat moves the magnifying glass up to the square code at the bottom of the long receipt and holds it there."
M[2A]="The two shopping carts roll a little toward each other and stop, the groceries wobble slightly."
M[2B]="The small astronaut mascot raises the paper in one hand, lowers it, then raises the paper in the other hand, the question mark bobs slightly."
M[5A]="The balance scale slowly tilts: the pan with the small purple bag goes down and the pan with the big orange bag goes up, then it settles."
for k in "$@"; do
  r=$(python3 scripts/estudio.py wan generar --clasificacion sintetico --imagen "$D/$k.png" --sin-personas-reales --duracion 2 --semilla 11 --timeout 400 --prompt "$A${M[$k]}$Z" 2>&1)
  e=$(echo "$r" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('estado') or ('denegado: '+str(d.get('motivo'))), '|', d.get('detalle',''), '|', d.get('archivo',''))" 2>/dev/null || echo "$r" | tail -3)
  echo "$k: $e"
  f=$(echo "$e" | awk -F'|' '{gsub(/ /,"",$3);print $3}')
  case "$e" in completo*) cp "$f" "$D/$k-wan.mp4";; *) echo "DETENIDO en $k"; exit 0;; esac
done
