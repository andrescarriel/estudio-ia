"""Genera fondos con flux.2-klein-4b (NVIDIA). Uso: python3 generar.py <dir_salida> <n> [ids...]"""
import json,base64,subprocess,sys,os,concurrent.futures as cf
PRE="Hand-drawn comic book illustration, thick black ink outlines, flat cel-shaded colors, halftone dots, video game key art. "
ST=" Inked 2D cartoon drawing, not a photo. Purple, turquoise, golden yellow and coral palette. No text, no letters, no numbers."
SC={
"1A":"Top-down overhead view of a wooden table in a small family restaurant with four plates: a bowl of soup, fried fish with golden plantain chips, a hamburger, a slice of cake. A hand coming in from the right edge puts a small blank white paper slip on the table.",
"3A":"Close-up of a supermarket checkout counter: a barcode scanner glowing with a red light, two identical plain silver cans with completely blank labels on the black conveyor belt, a cashier's hand holding one can next to the scanner.",
"3B":"A woman in her thirties stands in her home kitchen looking confused at a very long blank white paper receipt that she holds up with both hands; the receipt hangs down and reaches the floor. Full body, fictional cartoon character.",
"4A":"A man in his thirties pays with his smartphone at a small street food stall selling empanadas, holding the phone with a blank screen over the counter; a tray of golden empanadas in front, the vendor's hands visible. Fictional cartoon character.",
"4B":"Close-up of one hand holding a smartphone upright, facing the viewer, centered; the phone screen is plain white and completely blank. Plain purple background.",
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
