import random,math,base64,sys
INK="#161616"; CREAM="#F4EBD3"; GOLD="#F5B932"; GOLDL="#FAD46B"; LILA="#B79AE0"; PINK="#F29AC2"; TEALD="#083E40"
def daisy(cx,cy,r,rot=0):
    s=f'<g transform="translate({cx},{cy}) rotate({rot})">'
    for k in range(9):
        s+=f'<ellipse cx="0" cy="{-r*0.62}" rx="{r*0.24}" ry="{r*0.42}" fill="#fff" stroke="{INK}" stroke-width="3" transform="rotate({k*40})"/>'
    return s+f'<circle r="{r*0.27}" fill="{GOLD}" stroke="{INK}" stroke-width="3"/></g>'
def bubble(cx,cy,r):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-width="3.5"/><path d="M{cx-r*0.5} {cy-r*0.2} q{r*0.1} {-r*0.4} {r*0.45} {-r*0.45}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>'
def qr(x,y,size,seed=5,n=11):
    random.seed(seed); m=size/n; s=f'<g transform="translate({x},{y})">'
    def blk(i,j,w=1,h=1):
        jx,jy=random.uniform(-1.2,1.2),random.uniform(-1.2,1.2)
        return f'<rect x="{i*m+jx+1:.1f}" y="{j*m+jy+1:.1f}" width="{w*m-1.5:.1f}" height="{h*m-1.5:.1f}" rx="3" fill="{INK}"/>'
    def finder(i,j):
        return (f'<rect x="{i*m+2:.1f}" y="{j*m+2:.1f}" width="{3*m-4:.1f}" height="{3*m-4:.1f}" rx="5" fill="none" stroke="{INK}" stroke-width="{m*0.42:.1f}"/>'
                f'<rect x="{(i+1)*m+1:.1f}" y="{(j+1)*m+1:.1f}" width="{m-2:.1f}" height="{m-2:.1f}" rx="2" fill="{INK}"/>')
    s+=finder(0,0)+finder(n-3,0)+finder(0,n-3)
    for i in range(n):
        for j in range(n):
            if (i<4 and j<4) or (i>n-5 and j<4) or (i<4 and j>n-5): continue
            if random.random()<0.48: s+=blk(i,j)
    return s+'</g>'
def squig(x,y,w,seed):
    random.seed(seed); d=f"M{x} {y}"; n=int(w/14)
    for k in range(n): d+=f" q7 {random.choice([-6,5,-4,6])} 14 0"
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
FONT="font-family='Inter' font-weight='800'"
def bolsa():
    s='<g transform="translate(415,850) rotate(5)">'
    s+=f'<ellipse rx="232" ry="182" fill="{PINK}" stroke="{INK}" stroke-width="6"/>'
    s+=f'<ellipse rx="205" ry="150" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
    s+=f'<text x="0" y="12" text-anchor="middle" {FONT} font-size="70" fill="#6B3FA0" stroke="#6B3FA0" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" letter-spacing="2">ESPUMÍN</text>'
    s+=f'<text x="0" y="72" text-anchor="middle" {FONT} font-size="34" fill="{INK}">Floral · 2 kg</text>'
    s+='</g>'
    for a in [(150,640,46,10),(205,1085,54,30),(585,1075,48,-15),(120,930,36,0),(330,1125,34,20),(105,1010,30,40)]: s+=daisy(*a)
    for b in [(470,1100,22),(130,790,18),(655,840,16),(180,1000,12),(300,1010,10)]: s+=bubble(*b)
    return "3-bolsa-2.jpg",s
def recibo():
    s='<g transform="translate(238,468) rotate(-8.5) skewX(-2)">'
    s+=f'<text x="150" y="52" text-anchor="middle" {FONT} font-size="41" fill="{INK}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round">Mercado Alba</text>'
    s+=f'<path d="M12 78 h276" stroke="{INK}" stroke-width="5" stroke-dasharray="14 9" stroke-linecap="round"/>'
    for r in range(5):
        y=120+r*46
        s+=squig(16,y,[150,120,165,105,140][r],r)+squig(222,y,[50,44,56,40,50][r],r+9)
    s+=f'<path d="M12 345 h276" stroke="{INK}" stroke-width="5" stroke-dasharray="14 9" stroke-linecap="round"/>'
    s+=qr(22,385,262)
    s+='</g>'
    return "4-recibo-2.jpg",s
def pasillo():
    cx,cy=512,442
    s=f'<defs><radialGradient id="g"><stop offset="0" stop-color="{GOLDL}" stop-opacity=".95"/><stop offset=".55" stop-color="{GOLDL}" stop-opacity=".55"/><stop offset="1" stop-color="{GOLDL}" stop-opacity="0"/></radialGradient></defs>'
    s+=f'<circle cx="{cx}" cy="{cy}" r="120" fill="url(#g)"/>'
    for k in range(12):
        a=k*math.pi/6+0.26; r1=62; r2=104 if k%2 else 86
        s+=f'<line x1="{cx+r1*math.cos(a):.0f}" y1="{cy+r1*math.sin(a):.0f}" x2="{cx+r2*math.cos(a):.0f}" y2="{cy+r2*math.sin(a):.0f}" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
    s+=f'<g transform="translate({cx},{cy})"><path d="M-30 -42 Q0 -50 30 -42 L34 40 Q0 50 -34 40 Z" fill="{LILA}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
    s+=f'<path d="M-33 8 Q0 -6 33 8 L34 40 Q0 50 -34 40 Z" fill="{PINK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-27 -42 Q0 -33 27 -42" fill="none" stroke="{INK}" stroke-width="3"/></g>'
    def fl(x,y,r):
        t=""
        for k in range(5):
            a=k*2*math.pi/5-1.57; t+=f'<circle cx="{x+r*math.cos(a):.1f}" cy="{y+r*math.sin(a):.1f}" r="{r*0.72:.1f}" fill="#fff"/>'
        return t+f'<circle cx="{x}" cy="{y}" r="{r*0.5:.1f}" fill="{GOLD}"/>'
    s+=fl(cx-10,cy-14,6.5)+fl(cx+14,cy-4,5.5)+fl(cx-2,cy+24,5)
    return "2-pasillo-1.jpg",s
def entrada():
    return "1-entrada-1.jpg",f'<rect x="{EX}" y="{EY}" width="{EW}" height="{EH}" rx="3" fill="#E7E0D0" stroke="{INK}" stroke-width="3"/>'
EX,EY,EW,EH=412,222,76,40
def page(img,ov,dbg=False):
    b=base64.b64encode(open("v3/"+img,"rb").read()).decode()
    grid=""
    return f'''<html><head><meta charset='utf-8'></head><body style="margin:0;background:#000"><svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="6 0 756 1344">
<image href="data:image/jpeg;base64,{b}" width="768" height="1344"/>{ov}</svg></body></html>'''
if __name__=="__main__":
    for name in sys.argv[1:]:
        img,ov=globals()[name](); open(f"c-{name}.html","w").write(page(img,ov))
