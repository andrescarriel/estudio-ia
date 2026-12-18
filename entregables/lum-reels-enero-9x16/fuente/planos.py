"""Planos de LÜM Reels enero. Uso: python3 planos.py <id> [...]  ->  <id>.svg"""
import sys,math,random
from lumi import *
W=f'stroke="{INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"'
def despacho(carpeta_abierta=False):
    s=''
    # pared nocturna
    s+=f'<rect width="1080" height="1400" fill="{MOR}"/><rect width="1080" height="1400" fill="url(#htl)"/>'
    s+=f'<polygon points="0,0 1080,0 1080,420 0,640" fill="{MORD}" fill-opacity=".55"/>'
    # ventana con noche turquesa
    s+=f'<rect x="70" y="170" width="330" height="430" rx="10" fill="#12867F" {W}/>'
    s+=f'<rect x="70" y="170" width="330" height="430" rx="10" fill="url(#ht)"/>'
    s+=f'<path d="M300 260 a52 52 0 1 0 40 84 a40 40 0 1 1 -40 -84 Z" fill="{GOLDL}" {O4}/>'
    for a in [(130,250,14),(215,330,10),(150,420,12),(330,470,10),(250,230,8)]: s+=star4(*a,fill=GOLDL)
    s+=f'<path d="M70 600 V520 h50 v-40 h46 v60 h40 v-90 h56 v70 h44 v-36 h50 v60 h44 V600 Z" fill="{MORD}" {O4}/>'
    s+=f'<line x1="235" y1="170" x2="235" y2="600" {W}/><line x1="70" y1="385" x2="400" y2="385" {W}/>'
    s+=f'<rect x="70" y="170" width="330" height="430" rx="10" fill="none" {W}/>'
    return s
def escritorio(carpeta_abierta=False):
    s=''
    # cono de luz de la lámpara
    s+=f'<polygon points="770,1085 905,1120 760,1400 250,1400 220,1330" fill="{GOLDL}" fill-opacity=".30"/>'
    s+=f'<polygon points="770,1085 905,1120 760,1400 250,1400 220,1330" fill="url(#htg)"/>'
    # tablero y frente
    s+=f'<polygon points="-10,1400 60,1290 1020,1290 1090,1400" fill="#1B8F88" {W}/>'
    s+=f'<polygon points="620,1290 1020,1290 1090,1400 700,1400" fill="{TEAL}" fill-opacity=".6"/>'
    s+=f'<rect x="-10" y="1400" width="1100" height="530" fill="{TEAL}" {W}/>'
    s+=f'<rect x="-10" y="1400" width="1100" height="530" fill="url(#ht)"/>'
    s+=f'<rect x="-10" y="1400" width="1100" height="44" fill="{TEALD}" {O4}/>'
    s+=f'<rect x="150" y="1520" width="780" height="250" rx="14" fill="#0B4A4B" {W}/><rect x="470" y="1560" width="140" height="36" rx="18" fill="{GOLD}" {O}/>'
    # carpeta
    if not carpeta_abierta:
        s+=f'<polygon points="150,1382 205,1306 470,1306 500,1382" fill="{GOLD}" {W}/>'
        s+=f'<polygon points="205,1306 232,1290 330,1290 350,1306" fill="{GOLD}" {W}/>'
        s+=f'<polygon points="380,1306 470,1306 500,1382 420,1382" fill="#D99A1C"/><polygon points="150,1382 205,1306 470,1306 500,1382" fill="none" {W}/>'
        s+=f'<path d="M418 1300 v34 q0 12 12 12 q12 0 12 -12 v-40" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    else:
        s+=f'<polygon points="60,1385 130,1300 330,1300 330,1385" fill="{GOLD}" {W}/><polygon points="330,1385 330,1300 530,1300 600,1385" fill="{GOLD}" {W}/>'
        s+=f'<polygon points="350,1375 352,1312 510,1312 566,1375" fill="{CREAM}" {O}/>'
        for i,y in enumerate((1328,1344,1360)): s+=f'<path d="M{372+i*4} {y} h{120+i*22}" stroke="{INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="26 10"/>'
        s+=f'<polygon points="92,1375 146,1312 312,1312 312,1375" fill="{CREAM}" {O}/><circle cx="210" cy="1344" r="22" fill="{TQ}" {O4}/>'
        s+=f'<line x1="330" y1="1300" x2="330" y2="1385" {W}/>'
    # lámpara
    s+=f'<ellipse cx="900" cy="1346" rx="78" ry="22" fill="{CORAL}" {W}/>'
    s+=f'<path d="M900 1340 L960 1150 L850 1070" fill="none" stroke="{INK}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>'
    s+=f'<path d="M900 1340 L960 1150 L850 1070" fill="none" stroke="{CORAL}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'
    s+=f'<circle cx="960" cy="1150" r="15" fill="{GOLD}" {O}/>'
    s+=f'<g transform="translate(840,1070) rotate(18)"><path d="M-30 -52 L40 -52 L92 46 L-82 46 Z" fill="{CORAL}" {W}/><path d="M14 -52 L40 -52 L92 46 L50 46 Z" fill="{CORALD}"/><ellipse cx="5" cy="46" rx="87" ry="16" fill="{GOLDL}" {O}/></g>'
    return s
def E_ap():
    s=despacho()
    s+=f'<g transform="translate(540,1085) scale(2.3)">'+lumi(brazo_izq="lupa",ang=-48,mano_izq=(-104,84),sombrero_on=True,piernas=False)+'</g>'
    s+=escritorio(False)
    return svg(s,MORD)
def E_ci():
    s=despacho()
    s+=f'<g transform="translate(540,1085) scale(2.3)">'+lumi(brazo_izq="libre",mano_izq=(-96,92),sombrero_on=True,piernas=False)+'</g>'
    s+=escritorio(True)
    s+=f'<g transform="translate(700,1352) rotate(74)">'+lupa(0,0,0,r=30,L=50)+'</g>'
    return svg(s,MORD)
def P1B():
    s=fondo(MOR,(700,1100))+suelo(1600)
    s+=sombra(700,1660)+sombra(300,1650,190,26)
    s+=recibo(130,330,340,1250,filas=9,hi=(4,),rot=-3)
    s+=f'<g transform="translate(700,1250) scale(2.3)">'+lumi(brazo_izq="libre",mano_izq=(-110,30))+'</g>'
    for a in [(880,520,26,10),(960,700,16,0),(820,760,14,20)]: s+=star4(*a)
    return svg(s,MOR)
def P1C():
    s=fondo(MOR,(400,1250))+suelo(1640)
    s+=sombra(390,1690,270,30)+sombra(820,1720,200,28)
    s+=f'<g transform="translate(390,1160) rotate(-4)"><rect x="-230" y="-490" width="460" height="980" rx="56" fill="#22222A" {W}/><rect x="-200" y="-440" width="400" height="860" rx="26" fill="#FFFFFF" {O}/>'
    s+=f'<rect x="-60" y="-474" width="120" height="16" rx="8" fill="{INK}"/><path d="M96 -440 H174 Q200 -440 200 -414 V420 H150 Z" fill="#E9E6F2"/></g>'
    s+=f'<g transform="translate(820,1340) scale(2.1)">'+lumi(brazo_izq="libre",mano_izq=(-96,92),brazo_der="saludo")+'</g>'
    return svg(s,MOR)
def P3C():
    s=fondo(MOR,(420,1100))
    s+=f'<g transform="translate(18,22)">'+recibo(120,260,470,1380,filas=10,rot=2,sw=0).replace(CREAM,"#000").replace('fill-opacity=".7"','fill-opacity="0"')+'</g>' if False else ''
    s+=recibo(120,260,470,1380,filas=10,hi=(7,8),iguales=(7,8),rot=2)
    s+=sombra(810,1770,210,30)
    s+=f'<g transform="translate(810,1390) scale(2.2)">'+lumi(brazo_izq="lupa",ang=-40,mano_izq=(-100,-30))+'</g>'
    return svg(s,MOR)
def P4C():
    s=fondo(MORD)
    s+=f'<rect x="60" y="200" width="960" height="1010" rx="18" fill="#7A4E2B" {W}/><rect x="96" y="236" width="888" height="938" rx="8" fill="#D9A566" {O}/><rect x="96" y="236" width="888" height="938" rx="8" fill="url(#ht)"/>'
    # papelito con check
    s+=f'<g transform="translate(170,380) rotate(-5)"><rect width="270" height="290" fill="{CREAM}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
    s+=f'<circle cx="135" cy="130" r="78" fill="#3DBE6C" {O}/><path d="M98 132 L126 162 L176 100" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>'
    s+=squig(60,244,150,3)+f'<circle cx="135" cy="-4" r="16" fill="{CORAL}" {O4}/></g>'
    # recibo largo con código cuadrado
    s+=recibo(620,300,300,820,filas=5,codigo_abajo=True,rot=3)
    s+=f'<circle cx="762" cy="302" r="16" fill="{CORAL}" {O4}/>'
    s+=suelo(1640,TEAL)
    s+=sombra(430,1810,230,30)
    s+=f'<g transform="translate(430,1430) scale(-2.2,2.2)">'+lumi(brazo_izq="lupa",ang=-18,mano_izq=(-100,56),sombrero_on=True)+'</g>'
    return svg(s,MORD)
def interrogacion(x,y,k=1.0):
    d="M-58 -70 Q-58 -150 6 -150 Q72 -150 72 -86 Q72 -44 34 -18 Q10 0 10 34"
    return (f'<g transform="translate({x},{y}) scale({k})"><path d="{d}" fill="none" stroke="{INK}" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{GOLD}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="104" r="26" fill="{GOLD}" {W}/></g>')
def P2B():
    s=fondo(MOR,(540,1150))+suelo(1640)+sombra(540,1700,250,32)
    ri=recibo(-176,36,112,190,blanco=True,rot=6,sw=5); rd=recibo(66,36,112,190,blanco=True,rot=-6,sw=5)
    s+=f'<g transform="translate(540,1290) scale(2.4)">'+lumi(brazo_izq="libre",mano_izq=(-112,40),mano_der=(112,40),extra_izq=ri,extra_der=rd)+'</g>'
    s+=interrogacion(540,560,1.5)
    return svg(s,MOR)
def carrito(col):
    s=f'<path d="M-250 -250 L-200 -250 L-150 60 L190 60" fill="none" stroke="{INK}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="M-250 -250 L-200 -250 L-150 60 L190 60" fill="none" stroke="#C9D3D6" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'
    s+=f'<rect x="-286" y="-266" width="74" height="30" rx="15" fill="{col}" {O}/>'
    s+=f'<path d="M-182 -170 L250 -170 L196 20 L-154 20 Z" fill="#E9F1EE" fill-opacity=".9" {W}/>'
    for i in range(1,8):
        t=i/8; s+=f'<line x1="{-182+432*t:.0f}" y1="-170" x2="{-154+350*t:.0f}" y2="20" stroke="{INK}" stroke-width="5"/>'
    for i in range(1,4):
        t=i/4; s+=f'<line x1="{-182+28*t:.0f}" y1="{-170+190*t:.0f}" x2="{250-54*t:.0f}" y2="{-170+190*t:.0f}" stroke="{INK}" stroke-width="5"/>'
    s+=f'<path d="M-182 -170 L250 -170 L196 20 L-154 20 Z" fill="none" {W}/>'
    for x in (-120,160): s+=f'<line x1="{x}" y1="60" x2="{x}" y2="112" stroke="{INK}" stroke-width="16" stroke-linecap="round"/><circle cx="{x}" cy="128" r="34" fill="#22222A" {W}/><circle cx="{x}" cy="128" r="11" fill="#C9D3D6"/>'
    return s
def viveres():
    s=f'<g transform="translate(-110,-200) rotate(-14)"><rect x="-22" y="-150" width="44" height="170" rx="22" fill="#E8B26A" {O}/><path d="M-14 -110 l28 -14 M-14 -70 l28 -14 M-14 -30 l28 -14" {O4}/></g>'
    s+=f'<path d="M-60 -170 V-270 L-25 -310 L10 -270 V-170 Z" fill="#FFFFFF" {O}/><path d="M-60 -270 H10" {O4}/><rect x="-60" y="-240" width="70" height="34" fill="{TQ}" {O4}/>'
    s+=f'<path d="M40 -170 V-262 Q40 -280 52 -286 V-316 H78 V-286 Q90 -280 90 -262 V-170 Z" fill="#3DBE6C" {O}/><rect x="50" y="-330" width="30" height="18" rx="5" fill="{CORAL}" {O4}/>'
    s+=f'<rect x="112" y="-250" width="62" height="82" rx="8" fill="{CORAL}" {O}/><rect x="112" y="-226" width="62" height="30" fill="{CREAM}" {O4}/>'
    s+=f'<circle cx="206" cy="-200" r="34" fill="#E9483A" {O}/><path d="M206 -234 q4 -18 18 -22" fill="none" {O4}/>'
    return s
def P2A():
    s=fondo(MOR,(540,900))+suelo(1500,TEAL)
    s+=f'<polygon points="540,640 470,860 560,860 500,1080 650,800 556,800 620,640" fill="{GOLD}" {W}/>'
    for sx,x,col in ((1,255,CORAL),(-1,825,TQ)):
        s+=sombra(x,1512,250,26)
        s+=f'<g transform="translate({x},1330) scale({sx*0.9},0.9)">'+viveres()+carrito(col)+'</g>'
    return svg(s,MOR)
def bolsa(w,h,col,cold):
    return (f'<path d="M{-w/2} 0 Q{-w/2-10} {-h*0.6} {-w/2+8} {-h} L{w/2-8} {-h} Q{w/2+10} {-h*0.6} {w/2} 0 Z" fill="{col}" {W}/>'
            f'<path d="M{w*0.18} {-h} L{w/2-8} {-h} Q{w/2+10} {-h*0.6} {w/2} 0 L{w*0.22} 0 Z" fill="{cold}"/>'
            f'<path d="M{-w/2+8} {-h} l{w/8:.0f} -16 l{w/8:.0f} 16 l{w/8:.0f} -16 l{w/8:.0f} 16 l{w/8:.0f} -16 l{w/8:.0f} 16 l{w/8-2:.0f} -16 l{w/8-2:.0f} 16" fill="{col}" {O}/>'
            f'<ellipse cx="{-w*0.06}" cy="{-h*0.5}" rx="{w*0.26}" ry="{h*0.2}" fill="{CREAM}" {O}/><circle cx="{-w*0.06}" cy="{-h*0.5}" r="{w*0.09}" fill="{GOLD}" {O4}/>'
            f'<path d="M{-w/2} 0 Q{-w/2-10} {-h*0.6} {-w/2+8} {-h} L{w/2-8} {-h} Q{w/2+10} {-h*0.6} {w/2} 0 Z" fill="none" {W}/>')
def P5A():
    s=fondo(MOR,(540,760))+suelo(1500,TEAL)+sombra(540,1512,330,30)
    s+=f'<path d="M400 1500 Q400 1430 540 1430 Q680 1430 680 1500 Z" fill="{GOLD}" {W}/><rect x="516" y="640" width="48" height="800" rx="12" fill="{GOLD}" {W}/><rect x="544" y="640" width="20" height="800" fill="#D99A1C"/><rect x="516" y="640" width="48" height="800" rx="12" fill="none" {W}/>'
    s+=f'<rect x="170" y="660" width="740" height="34" rx="17" fill="{GOLD}" {W}/><circle cx="540" cy="677" r="40" fill="{CORAL}" {W}/><circle cx="540" cy="677" r="12" fill="{CREAM}"/>'
    for x,(bw,bh,c,cd) in ((210,(150,190,"#B79AE0","#8C6FC2")),(870,(250,330,CORAL,CORALD))):
        s+=f'<path d="M{x} 690 L{x-150} 1090 M{x} 690 L{x+150} 1090" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
        s+=f'<g transform="translate({x},1090)">'+bolsa(bw,bh,c,cd)+'</g>'
        s+=f'<path d="M{x-180} 1090 H{x+180} Q{x+150} 1170 {x} 1170 Q{x-150} 1170 {x-180} 1090 Z" fill="{GOLDL}" {W}/><path d="M{x+60} 1090 H{x+180} Q{x+150} 1170 {x+40} 1170 Z" fill="#D99A1C" fill-opacity=".6"/>'
        s+=f'<circle cx="{x}" cy="686" r="14" fill="{CREAM}" {O4}/>'
    return svg(s,MOR)
import base64,os
def sobre(img,ov=""):
    b=base64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"base",img),"rb").read()).decode()
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="6 0 756 1344">{DEFS}<image href="data:image/jpeg;base64,{b}" width="768" height="1344"/>{ov}</svg>'
def P3A(): return sobre("3A.jpg")
def P3B(): return sobre("3B.jpg")
def P4A():
    ov=f'<rect x="402" y="398" width="66" height="120" fill="{CORAL}" stroke="{INK}" stroke-width="4"/><rect x="-4" y="216" width="64" height="86" fill="#D9A566" stroke="{INK}" stroke-width="4"/>'
    return sobre("4A.jpg",ov)
def P4B(): return sobre("4B.jpg")
def plato(x,y,r,col="#FFFFFF"):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}" {W}/><circle cx="{x}" cy="{y}" r="{r*0.74}" fill="none" stroke="{INK}" stroke-width="4" stroke-opacity=".5"/>'
def P1A():
    s=f'<rect width="1080" height="1920" fill="#F4EBD3"/>'
    for i in range(-1,10):
        for j in range(-1,17):
            if (i+j)%2==0: s+=f'<rect x="{i*120}" y="{j*120}" width="120" height="120" fill="{TQ}" fill-opacity=".55"/>'
    s+='<rect width="1080" height="1920" fill="url(#ht)" opacity=".5"/>'
    # sopa
    s+=plato(300,470,200)+f'<circle cx="300" cy="470" r="150" fill="{OR}" {O}/><path d="M230 440 q30 -30 60 0 M310 520 q30 -30 60 0" fill="none" stroke="#FFE2A8" stroke-width="10" stroke-linecap="round"/>'
    s+=f'<circle cx="250" cy="520" r="20" fill="#3DBE6C" {O4}/><circle cx="350" cy="430" r="16" fill="#3DBE6C" {O4}/><circle cx="330" cy="470" r="14" fill="#F7D36B" {O4}/>'
    s+=f'<g transform="translate(430,330) rotate(40)"><rect x="-10" y="-150" width="20" height="130" rx="10" fill="#C9D3D6" {O}/><ellipse cx="0" cy="10" rx="34" ry="46" fill="#C9D3D6" {O}/></g>'
    # pescado con patacones
    s+=plato(760,560,230)
    s+=f'<g transform="translate(730,520) rotate(-18)"><path d="M-170 0 Q-70 -86 60 -40 L150 -84 L132 0 L150 84 L60 40 Q-70 86 -170 0 Z" fill="#E8A54A" {W}/><path d="M-60 -52 Q-40 0 -60 52 M0 -48 Q20 0 0 48" fill="none" {O4}/><circle cx="-118" cy="-10" r="10" fill="{INK}"/></g>'
    for (x,y) in [(650,690),(740,720),(840,690),(900,610)]: s+=f'<circle cx="{x}" cy="{y}" r="46" fill="{GOLD}" {O}/><circle cx="{x}" cy="{y}" r="24" fill="none" stroke="#D99A1C" stroke-width="5"/>'
    # hamburguesa
    s+=plato(300,1030,210)+f'<circle cx="300" cy="1030" r="150" fill="#3DBE6C" {O}/><circle cx="300" cy="1030" r="134" fill="{CORAL}" {O4}/><circle cx="300" cy="1030" r="120" fill="#D98A3A" {W}/><path d="M210 990 Q250 930 330 925" fill="none" stroke="#F0B56A" stroke-width="16" stroke-linecap="round"/>'
    for (x,y) in [(260,1000),(330,980),(300,1050),(360,1060),(240,1070),(310,1110)]: s+=f'<ellipse cx="{x}" cy="{y}" rx="9" ry="5" fill="{CREAM}" stroke="{INK}" stroke-width="2.5" transform="rotate(30 {x} {y})"/>'
    # pastel
    s+=plato(330,1560,190)+f'<path d="M220 1640 L420 1470 L470 1620 Z" fill="#F7D9E3" {W}/><path d="M220 1640 L420 1470 L436 1518 L262 1654 Z" fill="#FF8FB3" {O}/><circle cx="410" cy="1560" r="22" fill="#E9483A" {O}/>'
    s+=f'<g transform="translate(150,1700) rotate(-30)"><rect x="-8" y="-120" width="16" height="170" rx="8" fill="#C9D3D6" {O}/><path d="M-22 -190 v70 q22 20 44 0 v-70 M0 -190 v70" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/><path d="M-22 -190 v70 q22 20 44 0 v-70 M0 -190 v70" fill="none" stroke="#C9D3D6" stroke-width="7" stroke-linecap="round"/></g>'
    # vaso
    s+=f'<circle cx="640" cy="1010" r="78" fill="#BFF3EE" {W}/><circle cx="640" cy="1010" r="54" fill="{GOLDL}" {O}/>'
    # mano con la cuenta (entra por la derecha)
    s+=f'<g transform="translate(700,1400)">'
    s+=f'<g transform="rotate(-6)"><rect x="-150" y="-150" width="260" height="330" fill="{CREAM}" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'+squig(-110,-96,150,7,sw=8)
    s+=f'<path d="M-118 -60 H78" stroke="{INK}" stroke-width="5" stroke-dasharray="16 10" stroke-linecap="round"/>'
    for k in range(4): s+=squig(-118,-10+k*46,[120,90,130,100][k],k)+squig(34,-10+k*46,40,k+20)
    s+='</g>'
    s+=f'<rect x="230" y="-70" width="260" height="210" fill="{MORL}" {W}/><rect x="230" y="-70" width="260" height="210" fill="url(#ht)"/><rect x="214" y="-84" width="44" height="238" rx="12" fill="{MOR}" {W}/>'
    s+=f'<path d="M224 -64 Q120 -86 40 -40 Q-6 -20 30 6 Q-20 20 14 48 Q-22 66 20 90 Q0 118 50 122 Q150 150 224 126 Z" fill="#E0A27A" {W}/>'
    s+=f'<path d="M30 6 Q70 4 96 16 M14 48 Q60 44 92 56 M20 90 Q60 88 88 98" fill="none" {O4}/>'
    s+=f'<path d="M190 -62 Q110 -150 60 -110 Q40 -84 96 -62 Q130 -40 150 -10" fill="#E0A27A" {W}/>'
    s+='</g>'
    return svg(s,"#F4EBD3")
PLANOS={"E-ap":E_ap,"E-ci":E_ci,"1A":P1A,"1B":P1B,"1C":P1C,"3A":P3A,"3B":P3B,"3C":P3C,"4A":P4A,"4B":P4B,"4C":P4C,"2B":P2B,"2A":P2A,"5A":P5A}
if __name__=="__main__":
    for k in sys.argv[1:]:
        open(f"{k}.svg","w").write(PLANOS[k]())
