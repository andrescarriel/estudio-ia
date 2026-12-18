"""Lümi vectorial (mismo diseño que 05-escaneo-lumi) y utilidades comunes de la serie."""
import math
INK="#161616"; GOLD="#F5B932"; GOLDL="#FAD46B"; CREAM="#F4EBD3"; CORAL="#F0643C"; CORALD="#B93E22"
TQ="#3CC8C0"; TQD="#1F8A8A"; SUIT="#F7F1E3"; SUITD="#D9CDB4"; OR="#F28C2B"
MOR="#3B2670"; MORD="#261747"; MORL="#5A3FA0"; TEAL="#0E5A5A"; TEALD="#083E40"
O=f'stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
O4=f'stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'
DEFS=f'''<defs>
<pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="7" cy="7" r="3.2" fill="#000" fill-opacity=".25"/></pattern>
<pattern id="htl" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="3.2" fill="#fff" fill-opacity=".16"/></pattern>
<pattern id="htg" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="3.4" fill="{GOLDL}" fill-opacity=".5"/></pattern>
</defs>'''
def svg(body,bg):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">{DEFS}<rect width="1080" height="1920" fill="{bg}"/>{body}</svg>'
def star4(x,y,r,rot=0,fill=GOLD):
    p=[]
    for k in range(8):
        a=math.radians(rot)+k*math.pi/4; rr=r if k%2==0 else r*0.36
        p.append(f"{x+rr*math.sin(a):.1f},{y-rr*math.cos(a):.1f}")
    return f'<polygon points="{" ".join(p)}" fill="{fill}" stroke="{INK}" stroke-width="{5 if r>18 else 3.5}" stroke-linejoin="round"/>'
def lupa(x,y,ang=-35,r=38,L=62):
    """Lupa: mango parte de (x,y) (la mano) con ángulo ang (grados, 0 = hacia arriba)."""
    a=math.radians(ang); hx,hy=x+L*math.sin(a),y-L*math.cos(a); cx,cy=x+(L+r)*math.sin(a),y-(L+r)*math.cos(a)
    s=f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="{INK}" stroke-width="20" stroke-linecap="round"/>'
    s+=f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="#8A5A34" stroke-width="10" stroke-linecap="round"/>'
    s+=f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="#BFF3EE" fill-opacity=".55" stroke="{INK}" stroke-width="15"/>'
    s+=f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="none" stroke="{GOLD}" stroke-width="7"/>'
    s+=f'<path d="M{cx-r*0.55:.1f} {cy-r*0.1:.1f} q{r*0.08:.1f} {-r*0.4:.1f} {r*0.42:.1f} {-r*0.48:.1f}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
    return s
def sombrero():
    """Sombrero de detective (fedora) apoyado sobre el casco."""
    s='<g transform="translate(0,-150) rotate(-7)">'
    s+=f'<path d="M-62 4 Q-66 -62 -30 -70 Q0 -56 30 -70 Q66 -62 62 4 Z" fill="#7A4E2B" {O}/>'
    s+=f'<path d="M22 -66 Q64 -60 62 4 L30 4 Q40 -30 22 -66 Z" fill="#5A3519"/>'
    s+=f'<path d="M-63 -18 Q0 -4 63 -18 L62 4 Q0 16 -62 4 Z" fill="{CORAL}" {O4}/>'
    s+=f'<ellipse cx="0" cy="8" rx="112" ry="22" fill="#7A4E2B" {O}/>'
    s+=f'<path d="M-62 2 Q0 20 62 2" fill="none" {O4}/>'
    return s+'</g>'
def lumi(brazo_izq="lupa", ang=-35, mano_izq=(-98,92), sombrero_on=False, brazo_der="abajo", ojos="normal", piernas=True, extra_izq=""):
    """Lümi centrado: casco en (0,-66) r=102, cuerpo de y=28 a 136, pies hasta 174.
    brazo_izq: 'lupa' | 'libre' | 'arriba'; brazo_der: 'abajo' | 'saludo'."""
    s=''
    if piernas:
        for x in (-44,10): s+=f'<rect x="{x}" y="118" width="36" height="52" rx="14" fill="{SUIT}" {O}/><rect x="{x-3}" y="150" width="42" height="24" rx="11" fill="{OR}" {O}/>'
    if brazo_der=="saludo":
        s+=f'<path d="M48 50 Q104 30 108 -22 Q92 -36 78 -20 Q78 14 46 30 Z" fill="{SUIT}" {O}/><circle cx="96" cy="-30" r="15" fill="{OR}" {O4}/>'
    else:
        s+=f'<path d="M48 52 Q92 60 86 104 Q70 116 58 100 Z" fill="{SUIT}" {O}/><circle cx="76" cy="106" r="14" fill="{OR}" {O4}/>'
    s+=f'<rect x="-62" y="28" width="124" height="108" rx="40" fill="{SUIT}" {O}/>'
    s+=f'<path d="M22 30 Q62 34 62 70 V96 Q62 134 24 136 Z" fill="{SUITD}"/>'
    s+=f'<rect x="-38" y="30" width="15" height="104" fill="{OR}" {O4}/><rect x="23" y="30" width="15" height="104" fill="{OR}" {O4}/><rect x="-62" y="96" width="124" height="16" fill="{OR}" {O4}/>'
    s+=f'<rect x="-16" y="56" width="32" height="24" rx="6" fill="{TQ}" {O4}/>'
    s+=f'<rect x="-62" y="28" width="124" height="108" rx="40" fill="none" {O}/>'
    mx,my=mano_izq
    s+=f'<path d="M-50 46 Q{(mx-50)/2-22:.0f} {(my+46)/2-6:.0f} {mx-8} {my-10} Q{mx-4} {my+16} {mx+22} {my+6} Q-52 96 -44 78 Z" fill="{SUIT}" {O}/>'
    if brazo_izq=="lupa": s+=lupa(mx,my,ang)
    s+=extra_izq
    s+=f'<circle cx="{mx}" cy="{my}" r="15" fill="{OR}" {O4}/>'
    s+=f'<ellipse cx="0" cy="26" rx="58" ry="16" fill="{OR}" {O}/>'
    s+=f'<circle cx="0" cy="-66" r="80" fill="{TQ}" {O}/>'
    s+=f'<path d="M44 -132 Q84 -100 78 -52 Q66 -6 22 10 Q62 -40 44 -132 Z" fill="{TQD}" fill-opacity=".45"/>'
    s+=f'<path d="M-6 -146 Q-28 -176 4 -178 Q30 -176 20 -150 Q12 -160 4 -158 Q-2 -154 6 -144 Z" fill="{TQD}" {O4}/>'
    for x in (-33,33):
        s+=f'<ellipse cx="{x}" cy="-66" rx="21" ry="26" fill="#17171C" {O4}/><circle cx="{x-7}" cy="-76" r="8" fill="#fff"/><circle cx="{x+8}" cy="-56" r="4" fill="#fff"/>'
        s+=f'<ellipse cx="{x*1.72:.0f}" cy="-34" rx="14" ry="9" fill="#FF8FB3"/>'
    s+=f'<path d="M-13 -32 Q0 -12 13 -32 Z" fill="#7A2340" {O4}/>'
    s+=f'<circle cx="0" cy="-66" r="102" fill="#fff" fill-opacity=".16" {O}/>'
    s+=f'<path d="M-74 -112 Q-52 -148 -14 -158" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M-84 -84 q2 -8 5 -14" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>'
    if sombrero_on: s+=sombrero()
    return s
