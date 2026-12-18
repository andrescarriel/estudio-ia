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
PLANOS={"E-ap":E_ap}
if __name__=="__main__":
    for k in sys.argv[1:]:
        open(f"{k}.svg","w").write(PLANOS[k]())
