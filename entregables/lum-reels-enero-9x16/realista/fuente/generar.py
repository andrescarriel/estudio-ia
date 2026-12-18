"""Imágenes fijas fotorrealistas con flux.2-klein-4b (NVIDIA). Uso: python3 generar.py <dir_salida> <n> [ids...]"""
import json,base64,subprocess,sys,os,concurrent.futures as cf
PRE="Realistic photograph, vertical, sharp focus, natural colors. "
N=" No faces. Bare hands, no rings, no watches. No text, no letters, no numbers, no logos, no brand names."
G1=" Wooden restaurant table at night seen from directly above, warm lamp light."+N
GE=" Dark wooden desk at night, a desk lamp casts a warm pool of light, film noir detective mood. All paper is plain blank white."+N
G2=" All packaging is plain and unbranded with blank labels. Natural light."+N
G3=" Every package is completely blank: no printing, no labels, no words anywhere. Natural light. No people, no faces. One bare hand, no rings, no watch. No text, no letters, no numbers, no logos."
SC={
"1A":("Four half-eaten plates of food, drinking glasses, and in the center a small metal tray holding a blank white paper bill. Only two people are visible as hands: exactly two pairs of bare hands, one pair at the top edge and one pair at the bottom edge; one hand rests its fingers on the small tray.",G1),
"1B":("Exactly four smartphones lie face up in a row on the table: three with black screens turned off and one with a plain blank white glowing screen; one bare hand reaches for the glowing phone.",G1),
"1C":("The table is cleared and clean. Four hands holding drinking glasses clink them together over the center of the table in a toast.",G1),
"1D":("One hand holds a smartphone flat a few centimeters above a small blank white unprinted paper receipt lying on the table, screen facing down: we see only the matte black back of the phone with its camera lens. The receipt is visible beside the phone.",G1),
"1E":("A smartphone with a plain blank white screen lies on the table; one hand's thumb taps the screen.",G1),
"1F":("Close-up of a hand holding a smartphone with a plain blank white glowing screen, resting on a fabric sofa in a dim living room at night, soft warm lamp light in the background."," Natural light."+N),
"E-ap":("A closed brown manila folder and a magnifying glass lie on the desk next to the lit desk lamp. No hands.",GE),
"E-ci":("One hand rests on a closed brown manila folder; the other hand holds a wooden rubber stamp just above the folder. The folder is plain.",GE),
"3A":("A very long narrow blank white paper receipt lies on the desk under the lamp; one hand holds a magnifying glass over it.",GE),
"3B":("A very long narrow white paper receipt lies on the desk; one hand holds a yellow highlighter marker over it; two identical yellow highlighted stripes are on the receipt.",GE),
"3C":("A very long narrow blank white paper receipt lies on the desk; one hand brings a smartphone close above it; we see the plain black back of the phone.",GE),
"4A":("A very long narrow blank white paper receipt and a small short blank white paper slip lie side by side on the desk; one hand touches both papers, about to slide them apart.",GE),
"4B":("One hand holds a smartphone flat above a small short blank white paper slip on the desk; we see the plain black back of the phone.",GE),
"4C":("A very long narrow blank white paper receipt lies in the center of the desk; one hand pushes a small short blank white paper slip away to the side.",GE),
"2A":("View down into a metal shopping cart in a supermarket aisle holding a clear unprinted plastic bag of white rice, bare shiny silver tin cans with no labels, flat bare metal sardine tins, a plain brown kraft paper coffee bag, a plain solid yellow cardboard box with no print, loose tomatoes and onions. One hand on the cart handle. Background shelves heavily blurred.",G3),
"2B":("Inside a small Panamanian neighborhood corner grocery shop: a worn wooden counter with a glass display case, behind it crowded shelves full of groceries heavily blurred, a white iron security grille. On the counter: a clear bag of white rice, bare silver tin cans, flat sardine tins, a brown paper coffee bag, a plain yellow box, tomatoes and onions. One hand sets down a can.",G3),
"2C":("A one kilogram clear plastic bag of white rice and a plain silver tuna can side by side on a plain neutral beige background. No hands.",G2),
"2D":("A hand puts groceries into a plain beige cloth tote bag on a table: a clear unprinted plastic bag of white rice, bare shiny silver tin cans with no labels, flat bare metal sardine tins, a plain brown kraft paper coffee bag, a plain solid yellow cardboard box with no print, loose tomatoes and onions.",G3),
"5A":("Close-up of a supermarket shelf with one product in two sizes: a row of small plain solid teal boxes and a row of large plain solid teal boxes, completely unprinted. The shelf edge has small empty blank white tags. One hand takes a large teal box.",G3),
}
def gen(k,i,out):
    P=PRE+SC[k][0]+SC[k][1]; assert len(P)<=800,(k,len(P))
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
