"""Verifica las locuciones: transcripción local (faster-whisper small) contra el guion, ritmo, pausa máxima y tono. No sustituye escucharla."""
import json,subprocess,pathlib,re,unicodedata,difflib,numpy as np
from faster_whisper import WhisperModel
D=pathlib.Path(__file__).parent; m=WhisperModel('small',device='cpu',compute_type='int8')
def norm(s): return re.findall(r'\w+',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def tono(x,sr=16000):
    f=[]
    for i in range(0,len(x)-1024,512):
        w=x[i:i+1024]
        if np.sqrt((w**2).mean())<.03: continue
        w=w-w.mean(); a=np.correlate(w,w,'full')[1023:]; lo,hi=sr//350,sr//70; k=lo+int(a[lo:hi].argmax())
        if a[k]>.45*a[0]: f.append(sr/k)
    return np.array(f) if f else np.array([0])
out=['| Pieza | Toma | Dura | Pal/s | Pausa máx. | Tono medio (rango) | Coincide | Lo que oyó el transcriptor |','|---|---|---|---|---|---|---|---|']
for f in sorted((D/'piezas').glob('*.json')):
    for e in json.loads(f.read_text())['escenas']:
        if 't' not in e: continue
        s=f".estudio-ia/salidas/enero-{f.stem}-{e['id']}"
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',s+'.mp3','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
        t=' '.join(q.text.strip() for q in m.transcribe(x,language='es',beam_size=5)[0])
        r=difflib.SequenceMatcher(None,norm(e['t']),norm(t)).ratio(); a=json.load(open(s+'.alineacion.json')); st,en=a['character_start_times_seconds'],a['character_end_times_seconds']
        d=en[-1]-st[0]; env=np.array([np.abs(x[i:i+320]).max() for i in range(0,len(x),320)]); q=env<.02; mx=c=0
        for v in q[5:-10]: c=c+1 if v else 0; mx=max(mx,c)
        p=tono(x); out.append(f"| {f.stem} | {e['id']} | {len(x)/16000:.1f} s | {len(e['t'].split())/d:.1f} | {mx*.02:.2f} s | {np.median(p):.0f} Hz ({np.percentile(p,10):.0f}–{np.percentile(p,90):.0f}) | {r*100:.0f} % | {t} |")
(D/'VOZ.md').write_text('# Verificación de voz\n\n'+__doc__+'\n\n'+'\n'.join(out)+'\n'); print('\n'.join(out))
