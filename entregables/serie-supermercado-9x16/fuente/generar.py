import json,base64,subprocess,sys,concurrent.futures as cf
PRE="Hand-drawn comic book illustration, thick black ink outlines, flat cel-shaded colors, halftone dots, video game key art. "
ST=" Inked 2D cartoon drawing, not a photo. Teal-green, golden yellow, cream, coral palette, warm golden light."
SC={
"1-entrada":"A woman seen from behind pushing an empty shopping cart through the open glass sliding doors of a supermarket entrance, colorful grocery shelves visible inside. She has a dark ponytail, coral jacket, blue jeans, white sneakers. Palm trees and pastel buildings on the street at the sides. Low camera angle. Plain wall upper left. No text.",
"2-pasillo":"A woman in a coral jacket, dark ponytail, blue jeans and white sneakers, seen from behind, pushing a shopping cart down a long supermarket aisle of cleaning products, one-point perspective, low camera angle. At the far end of the aisle one lilac-and-pink detergent bag with white flowers glows inside a bright golden halo with light rays. Shelves full of plain colorful bottles and boxes without labels. No text.",
"3-bolsa":"Extreme close-up of a woman's hand with a coral jacket sleeve grabbing a large lilac and pink pillow-shaped plastic bag of powder detergent from a supermarket shelf. The bag faces the viewer and fills the frame, decorated with white and yellow daisies and soap bubbles around a big empty blank cream oval label in its center. Golden glowing outline around the bag. Dark teal-green shelf background. No text.",
"4-recibo":"Close-up of a small receipt printer on a supermarket checkout counter. A long blank cream paper receipt comes out of the printer and hangs toward the viewer in the center, flat, completely blank. A woman's hand with a coral sleeve reaches for the receipt from the right. Beside the printer on the black conveyor belt, a lilac-and-pink detergent bag with white flowers. Teal-green background. No text.",
"5-escaneo":"A cute small astronaut mascot stands on a wooden table at the lower right: turquoise face, huge dark shiny eyes, pink cheeks, hair tuft, round glass helmet, white spacesuit with orange straps, holding a yellow flashlight shining on a paper receipt; golden four-pointed stars rise from the beam. In the center a woman's hand with a coral sleeve holds a smartphone above the receipt; the phone screen shows a square pixel code framed by four bright corner brackets. No text.",
"6-premios":"Three objects floating in a triangle on a deep teal-green background with bold radiating rays: a paper cup with a lid and rising steam; a paper shopping bag with a folded shirt and a hanger; a plain blank card beside a small cardboard box. Each object has a golden glow and thick black outlines. Many golden four-pointed stars swirl upward around them. Only rays at top and bottom. No text, no logos.",
}
STEPS=int(sys.argv[2])
def gen(k,i):
    P=PRE+SC[k]+ST; assert len(P)<=800,(k,len(P))
    body=json.dumps({"prompt":P,"width":768,"height":1344,"steps":STEPS})
    last=""
    for _ in range(3):
        r=subprocess.run(["curl","-sS","-m","180","https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b","-H","Authorization: Bearer dummy","-H","Accept: application/json","-H","Content-Type: application/json","-d",body],capture_output=True,text=True)
        try:
            a=json.loads(r.stdout)["artifacts"][0]
            if a["finishReason"]=="SUCCESS":
                open(f"v3/{k}-{i}.jpg","wb").write(base64.b64decode(a["base64"])); return k,i,"ok"
            last=a["finishReason"]
        except Exception: last=r.stdout[:200]
    return k,i,last
for k in SC: assert len(PRE+SC[k]+ST)<=800,(k,len(PRE+SC[k]+ST))
ks=sys.argv[3:] or list(SC); n=int(sys.argv[1])
with cf.ThreadPoolExecutor(3) as ex:
    for r in ex.map(lambda a:gen(*a),[(k,i) for k in ks for i in range(n)]): print(*r)
