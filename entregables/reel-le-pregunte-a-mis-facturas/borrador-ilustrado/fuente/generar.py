"""Genera las imágenes fijas con flux.2-klein-4b (NVIDIA). Uso: python3 generar.py <dir_salida> <n> [ids...]"""
import json,base64,subprocess,sys,os,concurrent.futures as cf
PRE="Hand-drawn comic book illustration, thick black ink outlines, flat cel-shaded colors, halftone dots, video game key art. "
ST=" Light pale wooden table, warm light. No faces. Inked 2D cartoon drawing, not a photo. All paper is completely blank white. No text, no letters, no numbers, no logos."
SC={
"01-pila":"Top-down overhead view of a very pale cream birch wood table. Two adult hands hold an open brown leather wallet upside down; many small crumpled plain white paper slips are falling out of it onto a big pile of crumpled plain white paper slips on the pale table.",
"02a-bolsillo":"Close-up from behind of the back pocket of blue denim jeans; one hand with five fingers is pulling a crumpled blank white paper receipt out of the back pocket.",
"02b-guantera":"Close-up inside a car: the open glove compartment of the dashboard; one hand with five fingers is pulling a blank white paper receipt out of the glove compartment.",
"02c-monedero":"Close-up over a table: one hand holds a small coin purse with an open zipper, the other hand pulls a folded blank white paper receipt out of the coin purse.",
"02d-bolsa":"Close-up over a pale cream wooden table: a hand with five fingers holds up a long narrow plain white paper slip, pulling it halfway out of the open top of a thin crinkled white plastic grocery carrier bag with loop handles. The paper slip is large and clearly visible above the bag.",
"03-escaneo":"Top-down overhead view of a very pale cream birch wood table with a pile of crumpled plain white paper slips, every slip empty with nothing printed on it. One hand holds a smartphone flat above the pile; its screen is turned off, plain black.",
"06-cierre":"Top-down overhead view of a clean empty table. One smartphone lies in the center of the table with its screen turned off, plain black blank screen. Nothing else on the table, no hands, no paper.",
}
def gen(k,i,out):
    P=PRE+SC[k]+ST; assert len(P)<=800,(k,len(P))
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
