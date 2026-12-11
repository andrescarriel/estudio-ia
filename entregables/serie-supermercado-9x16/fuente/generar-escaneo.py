import json,base64,subprocess,concurrent.futures as cf
P="Hand-drawn comic book illustration, thick black ink outlines, flat cel-shaded colors, halftone dots. Top-down view: a woman's hand with a coral jacket sleeve holds a smartphone with a blank white screen above a long blank cream paper receipt lying on a wooden table, in the center. In the lower right corner of the table stands a tiny cute astronaut mascot with turquoise face, huge dark shiny eyes, pink cheeks, hair tuft, round glass helmet, white spacesuit with orange straps, holding a yellow flashlight pointed at the receipt, golden four-pointed stars rising from its beam. No text. Inked 2D cartoon drawing, not a photo. Teal-green, golden yellow, cream, coral palette."
def gen(i):
    r=subprocess.run(["curl","-sS","-m","100","https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b","-H","Authorization: Bearer dummy","-H","Accept: application/json","-H","Content-Type: application/json","-d",json.dumps({"prompt":P,"width":768,"height":1344,"steps":4})],capture_output=True,text=True)
    try:
        a=json.loads(r.stdout)["artifacts"][0]
        if a["finishReason"]=="SUCCESS": open(f"v5/{i}.jpg","wb").write(base64.b64decode(a["base64"])); return i,"ok"
        return i,a["finishReason"]
    except Exception: return i,(r.stdout or r.stderr)[:120]
a=json.load(open("p5.json"))["artifacts"][0]; print("p",a["finishReason"]); open("v5/p.jpg","wb").write(base64.b64decode(a["base64"]))
with cf.ThreadPoolExecutor(2) as ex:
    for r in ex.map(gen,range(4)): print(*r)
