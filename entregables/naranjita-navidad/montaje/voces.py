"""Locuciones con la voz autorizada «narrador» y el modelo expresivo v3, por el plugin (cuota ya incluida).
Desde la raíz: python3 entregables/naranjita-navidad/montaje/voces.py [toma ...]"""
import json, pathlib, sys, time
sys.dont_write_bytecode = True
sys.path.insert(0, 'scripts')
from estudio_ia import voz
T = json.loads((pathlib.Path(__file__).parent / 'voces.json').read_text())
for k in sys.argv[1:] or T:
    s = f'.estudio-ia/salidas/naranjita-{k}.mp3'
    if pathlib.Path(s).exists():
        continue
    r = voz.locucion(texto=T[k], salida=s, permiso_usuario=True, voz='narrador', modelo='eleven_v3')
    print(k, r.get('error') or 'ok', len(T[k]), flush=True)
    time.sleep(10)
