"""Genera las imágenes fijas fotorrealistas con flux.2-klein-4b (NVIDIA). Uso: python3 generar.py <dir_salida> <n> [ids...]"""
import json,base64,subprocess,sys,os,concurrent.futures as cf
PRE="Realistic photograph, vertical, sharp focus, natural colors. "
ST=" Light pale oak wood table, warm late afternoon sunlight. Bare adult hands with light tan skin, short nails, no rings, no watch, no bracelets. No face. All paper is plain blank white thermal paper with nothing printed. No text, no letters, no numbers, no logos."
ST2=" Still life product photo. No text, no letters, no numbers, no logos."
ST3=" The paper is empty white with nothing printed. No text, no letters, no numbers, no logos, no jewelry."
SC={
"01-pila":"Top-down overhead view. Two hands hold an open brown leather wallet upside down over the table; crumpled blank white paper receipts are falling out of it onto a pile of many crumpled blank white paper receipts on the table.",
"02a-bolsillo":"Close-up from behind of the back pocket of blue denim jeans worn by a person; one hand is pulling a crumpled blank white paper receipt out of the back pocket.",
"02b-guantera":"Close-up inside a car in warm late afternoon sunlight: the open glove box in the dark grey dashboard on the passenger side; one bare hand with light tan skin, short nails, bare fingers without any ring or watch, is pulling a small crumpled plain white unprinted paper slip out of the glove box. No face.",
"02c-monedero":"Close-up over the table: one hand holds a small brown leather coin purse with an open zipper, the other hand pulls a folded blank white paper receipt out of it.",
"02d-bolsa":"Close-up over the table: one hand pulls a long narrow blank white paper receipt halfway out of the open top of a thin crinkled plain white plastic supermarket carrier bag with loop handles.",
"03-escaneo":"Top-down overhead view of a light pale oak wood table in strong golden late afternoon sunlight with long soft shadows. On it a pile of many crumpled plain white unprinted paper slips. One hand holds a smartphone flat just above the pile, screen facing down: only its plain matte black back with a camera lens is visible.",
"06-cierre":"Top-down overhead view of a clean empty light pale oak wood table in warm late afternoon sunlight. One smartphone lies alone in the center with its screen turned off, plain black blank glass. Nothing else on the table. No people, no hands, no paper.",
}
def gen(k,i,out):
    P=PRE+SC[k]+(ST2 if k=="06-cierre" else ST3 if k=="02b-guantera" else ST); assert len(P)<=800,(k,len(P))
    for _ in range(2):
        r=subprocess.run(["curl","-sS","-m","110","https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b","-H","Authorization: Bearer dummy","-H","Accept: application/json","-H","Content-Type: application/json","-d",json.dumps({"prompt":P,"width":768,"height":1344,"steps":4})],capture_output=True,text=True)
        try:
            a=json.loads(r.stdout)["artifacts"][0]
            if a["finishReason"]=="SUCCESS":
                open(os.path.join(out,f"{k}-{i}.jpg"),"wb").write(base64.b64decode(a["base64"])); return k,i,"ok"
            last=a["finishReason"]
        except Exception: last=(r.stdout or r.stderr)[:120]
    return k,i,last
if __name__=="__main__":
    out=sys.argv[1]; n=int(sys.argv[2]); ks=sys.argv[3:] or list(SC); os.makedirs(out,exist_ok=True)
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda a:gen(*a,out),[(k,i) for k in ks for i in range(n)]): print(*r,flush=True)
