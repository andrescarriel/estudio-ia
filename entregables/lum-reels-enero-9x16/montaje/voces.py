"""Genera las locuciones que falten con el plugin (cuota ya incluida). Uso, desde la raíz del repo: python3 .../voces.py [pieza ...]"""
import json,subprocess,sys,pathlib,time
D=pathlib.Path(__file__).parent; n=0
for f in sorted((D/'piezas').glob('*.json')):
    if sys.argv[1:] and f.stem not in sys.argv[1:]: continue
    p=json.loads(f.read_text())
    for e in p['escenas']:
        if 't' not in e: continue
        s=f".estudio-ia/salidas/enero-{f.stem}-{e['id']}.mp3"
        if pathlib.Path(s).exists(): continue
        r=subprocess.run(['python3','scripts/estudio.py','voz','locucion','--texto',e['t'],'--salida',s,'--permiso-usuario','--voz',p['voz']],capture_output=True,text=True)
        time.sleep(12)  # sin pausa, ElevenLabs responde 429
        n+=len(e['t']); ok=pathlib.Path(s).exists(); print(f.stem,e['id'],'ok' if ok else (r.stdout+r.stderr)[-400:])
        if not ok: sys.exit(1)
print('caracteres',n)
