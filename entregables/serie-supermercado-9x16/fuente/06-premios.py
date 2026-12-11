import math,random
random.seed(8)
TEAL="#0E5A5A"; TEAL2="#136B69"; TEALD="#083E40"; GOLD="#F5B932"; GOLDL="#FAD46B"; CREAM="#F6E9C8"; CREAMD="#DCC89A"
CORAL="#F0643C"; CORALD="#B93E22"; INK="#141414"; KRAFT="#D9A566"; KRAFTD="#B07E44"
o=f'stroke="{INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"'
o5=f'stroke="{INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'
S=[];A=S.append
A(f'''<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
<pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="7" cy="7" r="3.2" fill="#000" fill-opacity=".25"/></pattern>
<pattern id="htg" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="3.4" fill="{GOLDL}" fill-opacity=".55"/></pattern>
<radialGradient id="rg"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="vg"><stop offset=".5" stop-color="{TEALD}" stop-opacity="0"/><stop offset="1" stop-color="{TEALD}" stop-opacity=".75"/></radialGradient>
</defs><rect width="1080" height="1920" fill="{TEAL}"/>''')
cx,cy=540,930
n=28
for k in range(n):
    if k%2: continue
    a0=2*math.pi*k/n; a1=2*math.pi*(k+1)/n; R=2400
    A(f'<polygon points="{cx},{cy} {cx+R*math.cos(a0):.0f},{cy+R*math.sin(a0):.0f} {cx+R*math.cos(a1):.0f},{cy+R*math.sin(a1):.0f}" fill="{TEAL2}"/>')
A('<rect width="1080" height="1920" fill="url(#vg)"/>')
def glow(x,y,r):
    A(f'<mask id="m{x}{y}"><circle cx="{x}" cy="{y}" r="{r*1.35}" fill="url(#rg)"/></mask>')
    A(f'<rect x="{x-r*1.4}" y="{y-r*1.4}" width="{r*2.8}" height="{r*2.8}" fill="url(#htg)" mask="url(#m{x}{y})"/>')
    A(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{GOLDL}" fill-opacity=".30"/><circle cx="{x}" cy="{y}" r="{r*0.72}" fill="{GOLDL}" fill-opacity=".45"/>')
def star(x,y,r,rot=0,front=False):
    p=[]
    for k in range(8):
        a=math.radians(rot)+k*math.pi/4; rr=r if k%2==0 else r*0.36
        p.append(f"{x+rr*math.sin(a):.1f},{y-rr*math.cos(a):.1f}")
    return f'<polygon points="{" ".join(p)}" fill="{GOLD if r>14 else GOLDL}" stroke="{INK}" stroke-width="{5 if r>18 else 3.5}" stroke-linejoin="round"/>'
items=[(540,690,205),(292,1150,205),(792,1150,205)]
for g in items: glow(*g)
# stars: upward swirl inside band
stars=[]
for i in range(58):
    t=i/58; y=1425-t*1010; amp=430-120*t
    x=540+amp*math.sin(t*5.2*math.pi+0.6)+random.uniform(-45,45)
    r=random.choice([10,12,14,18,22,26,32])
    if any((x-ix)**2+(y-iy)**2<(150+r)**2 for ix,iy,_ in items): continue
    if not (40<x<1040 and 400<y<1430): continue
    stars.append((x,y,r,random.uniform(-20,20)))
for s in stars: A(star(*s))
# CUP
A('<g transform="translate(540,690)">')
A('<g transform="translate(0,-205) scale(.75) translate(0,205)">')
A(f'<path d="M-6 -205 q-40 -34 -4 -68 q34 -30 0 -62 M52 -210 q-34 -30 0 -58 q28 -26 4 -52 M-62 -210 q-26 -24 0 -48" fill="none" stroke="{INK}" stroke-width="20" stroke-linecap="round"/>')
A(f'<path d="M-6 -205 q-40 -34 -4 -68 q34 -30 0 -62 M52 -210 q-34 -30 0 -58 q28 -26 4 -52 M-62 -210 q-26 -24 0 -48" fill="none" stroke="#FFFDF4" stroke-width="10" stroke-linecap="round"/>')
A('</g>')
A(f'<path d="M-98 -110 L98 -110 L70 170 Q0 186 -70 170 Z" fill="{CREAM}" {o}/>')
A(f'<path d="M40 -110 L98 -110 L70 170 Q52 176 30 179 Z" fill="{CREAMD}"/>')
A(f'<path d="M-91 -40 L91 -40 L80 80 Q0 94 -80 80 Z" fill="{CORAL}" {o5}/><path d="M38 -40 L91 -40 L80 80 Q60 86 36 89 Z" fill="{CORALD}"/><path d="M38 -40 L91 -40 L80 80 Q60 86 36 89 Z" fill="url(#ht)"/>')
A(f'<path d="M-98 -110 L98 -110 L70 170 Q0 186 -70 170 Z" fill="none" {o}/>')
A(f'<path d="M-112 -110 Q-112 -140 -92 -142 L-84 -172 Q0 -186 84 -172 L92 -142 Q112 -140 112 -110 Z" fill="#FFFDF4" {o}/><path d="M-92 -142 L92 -142" {o5}/>')
A(f'<rect x="22" y="-170" width="34" height="12" rx="6" fill="{INK}"/>')
A('</g>')
# SHOPPING BAG with shirt + hanger
A('<g transform="translate(292,1160)">')
A(f'<path d="M0 -250 q-4 -52 26 -52 q26 0 22 26" fill="none" stroke="{INK}" stroke-width="18" stroke-linecap="round"/><path d="M0 -250 q-4 -52 26 -52 q26 0 22 26" fill="none" stroke="#C9D3D6" stroke-width="8" stroke-linecap="round"/>')
A(f'<path d="M0 -252 L-110 -175 L110 -175 Z" fill="none" stroke="{INK}" stroke-width="18" stroke-linejoin="round"/><path d="M0 -252 L-110 -175 L110 -175 Z" fill="none" stroke="#C9D3D6" stroke-width="8" stroke-linejoin="round"/>')
A(f'<path d="M-96 -92 L-96 -168 Q-60 -196 -30 -200 L0 -168 L30 -200 Q60 -196 96 -168 L96 -92 Z" fill="{CORAL}" {o}/>')
A(f'<path d="M-30 -200 L0 -150 L30 -200 L14 -214 L0 -196 L-14 -214 Z" fill="{CREAM}" {o5}/><path d="M0 -150 V-92" {o5}/><circle cx="0" cy="-126" r="6" fill="{CREAM}" stroke="{INK}" stroke-width="3"/>')
A(f'<path d="M-128 -100 L128 -100 L112 160 L-112 160 Z" fill="{KRAFT}" {o}/>')
A(f'<path d="M60 -100 L128 -100 L112 160 L52 160 Z" fill="{KRAFTD}"/><path d="M60 -100 L128 -100 L112 160 L52 160 Z" fill="url(#ht)"/>')
A(f'<path d="M-128 -100 L128 -100 L112 160 L-112 160 Z" fill="none" {o}/>')
A(f'<path d="M-62 -100 Q-62 -20 0 -20 Q62 -20 62 -100" fill="none" stroke="{INK}" stroke-width="20" stroke-linecap="round"/><path d="M-62 -100 Q-62 -20 0 -20 Q62 -20 62 -100" fill="none" stroke="{CREAM}" stroke-width="9" stroke-linecap="round"/>')
A(f'<path d="M-128 -100 L128 -100" {o}/>')
A('</g>')
# GIFT CARD + PARCEL
A('<g transform="translate(792,1160)">')
# parcel
A(f'<path d="M-20 -30 L130 -30 L130 120 L-20 120 Z" fill="{KRAFT}" {o}/><path d="M-20 -30 L20 -78 L165 -78 L130 -30 Z" fill="#E8BC80" {o}/><path d="M130 -30 L165 -78 L165 66 L130 120 Z" fill="{KRAFTD}" {o}/><path d="M130 -30 L165 -78 L165 66 L130 120 Z" fill="url(#ht)"/>')
A(f'<path d="M40 -30 L76 -78 L104 -78 L70 -30 Z" fill="{CREAM}" {o5}/><path d="M40 -30 H70 V28 L55 16 L40 28 Z" fill="{CREAM}" {o5}/>')
# card
A('<g transform="translate(-70,-60) rotate(-14)">')
A(f'<rect x="-125" y="-80" width="250" height="160" rx="18" fill="{GOLD}" {o}/>')
A(f'<path d="M40 -80 H107 Q125 -80 125 -62 V62 Q125 80 107 80 H70 Z" fill="#D99A1C"/><path d="M40 -80 H107 Q125 -80 125 -62 V62 Q125 80 107 80 H70 Z" fill="url(#ht)"/>')
A(f'<rect x="-125" y="-18" width="250" height="34" fill="{CORAL}" {o5}/><rect x="-66" y="-80" width="34" height="160" fill="{CORAL}" {o5}/>')
A(f'<path d="M-49 -2 q-56 -52 -62 -8 q-2 36 62 8 Z M-49 -2 q56 -52 62 -8 q2 36 -62 8 Z" fill="{CORAL}" {o5}/><circle cx="-49" cy="-2" r="14" fill="{CORALD}" {o5}/>')
A(f'<rect x="-125" y="-80" width="250" height="160" rx="18" fill="none" {o}/>')
A('</g></g>')
for s in [(430,880,24,10),(660,900,18,-12),(540,1260,28,8),(150,860,20,0),(930,870,22,15)]: A(star(*s))
A('</svg>')
open('premios.svg','w').write("\n".join(S))
