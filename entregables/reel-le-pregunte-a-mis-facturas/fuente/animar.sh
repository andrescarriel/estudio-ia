#!/bin/bash
# Anima las tomas con Wan 2.2 (imagen a video) a través de la compuerta del plugin. Uso: animar.sh <id> [...]
# Se ejecuta desde la raíz del repositorio. Se detiene en la primera toma que no quede "completo".
# SEM=<n> cambia la semilla para rehacer una toma. IMG=<png> y SAL=<mp4> cambian la imagen de partida y la salida
# (para la segunda mitad de 03-escaneo, que parte del último fotograma de la primera).
D=entregables/reel-le-pregunte-a-mis-facturas
A="Locked static camera, no zoom, no camera movement. Realistic footage. "
Z=" The hand keeps five fingers and a natural shape, no rings. All paper stays plain blank white, no text appears. Everything else stays still."
declare -A M S
M[01-pila]="The two hands tip the brown leather wallet upside down and shake it, crumpled white paper slips fall out of it onto the pile on the table, the pile grows."
M[02a-bolsillo]="The hand pulls the crumpled white paper slip up and completely out of the jeans back pocket."
M[02b-guantera]="The hand pulls the white paper slip out of the open glove box toward the right."
M[02c-monedero]="The hand pulls the folded white paper slip out of the small coin purse toward the lower right, the other hand holds the purse."
M[02d-bolsa]="The hand lifts the long white paper slip up and out of the white plastic bag, the bag crinkles slightly."
M[03-escaneo]="The hand slowly glides the black phone, held flat just above the pile with its back to the camera, from one paper slip to the next: to the left, then up, then to the right, pausing briefly over each slip. The paper pile does not move."
S[01-pila]=2; S[02a-bolsillo]=2; S[02b-guantera]=2; S[02c-monedero]=2; S[02d-bolsa]=2; S[03-escaneo]=4
for k in "$@"; do
  r=$(python3 scripts/estudio.py wan generar --clasificacion sintetico --imagen "${IMG:-$D/$k.png}" --sin-personas-reales --duracion ${S[$k]} --semilla ${SEM:-11} --timeout 500 --prompt "$A${M[$k]}$Z" 2>&1)
  e=$(echo "$r" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('estado') or ('denegado: '+str(d.get('motivo'))), '|', d.get('detalle',''), '|', d.get('archivo',''))" 2>/dev/null || echo "$r" | tail -3)
  echo "$k: $e"
  f=$(echo "$e" | awk -F'|' '{gsub(/ /,"",$3);print $3}')
  case "$e" in completo*) cp "$f" "${SAL:-$D/$k.mp4}";; *) echo "DETENIDO en $k"; exit 0;; esac
done
