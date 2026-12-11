import random
random.seed(4)
TEAL="#0E5A5A"; TEALD="#083E40"; TEALL="#1F8A80"; GOLD="#F5B932"; GOLDL="#FAD46B"; CREAM="#F6E9C8"; CREAMD="#E4CF9E"
CORAL="#F0643C"; CORALD="#B93E22"; INK="#141414"; JEAN="#2F62A8"; JEAND="#1D3F78"; HAIR="#1E1A22"; SKIN="#C98B62"
PROD=[CORAL,GOLD,TEALL,"#F6E9C8","#E9483A","#3E9BB5","#F28C4B","#7DBB6B",GOLDL,TEAL]
o=f'stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"'
o4=f'stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'
S=[]
A=S.append
A(f'''<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<defs>
<pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="7" cy="7" r="3.2" fill="#000" fill-opacity=".22"/></pattern>
<pattern id="htl" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="7" cy="7" r="2.6" fill="{CORAL}" fill-opacity=".35"/></pattern>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="mfade"><rect x="0" y="250" width="1080" height="330" fill="url(#fade)"/></mask>
<clipPath id="door"><rect x="300" y="790" width="480" height="690"/></clipPath>
<clipPath id="street"><rect x="900" y="0" width="180" height="1480"/></clipPath>
</defs>''')
# sky
A(f'<rect width="1080" height="1920" fill="{CREAM}"/>')
A(f'<rect y="300" width="1080" height="400" fill="{GOLDL}"/><rect y="440" width="1080" height="300" fill="{GOLD}"/>')
A('<rect x="0" y="250" width="1080" height="330" fill="url(#htl)" mask="url(#mfade)"/>')
# clouds right

# street strip at right: pastel buildings
A('<g clip-path="url(#street)">')
for (x,y,w,h,c) in [(900,560,200,940,"#F4A6A0"),(960,700,140,800,"#A9DCC6"),(1010,860,90,640,"#F8D98B")]:
    A(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {o}/>')
    for r in range(4):
        for cc in range(2):
            wx=x+22+cc*62; wy=y+40+r*110
            if wy<1380: A(f'<rect x="{wx}" y="{wy}" width="34" height="56" fill="{TEAL}" {o4}/>')
A(f'<polygon points="900,560 1080,560 1080,1480 900,1480" fill="{TEALD}" fill-opacity=".0"/>')
A('</g>')
# palm behind roof (crown only) and palm at right
def palm(cx,cy,s=1.0,trunk=None):
    if trunk:
        x0,y0=trunk
        A(f'<path d="M{x0-16} {y0} Q{x0-40} {(y0+cy)/2} {cx-9} {cy} L{cx+9} {cy} Q{x0-8} {(y0+cy)/2} {x0+16} {y0} Z" fill="#8A5A34" {o}/>')
        for i in range(1,9):
            t=i/9; yy=y0+(cy-y0)*t; xx=x0+(cx-x0)*t-24*(1-(2*t-1)**2)
            A(f'<path d="M{xx-13+4*t} {yy} q13 -8 {26-8*t} 0" fill="none" {o4}/>')
    fr=[(-200,-40,-120,-150),(-150,90,-150,-60),(-120,-150,-10,-170),(120,-150,10,-170),(190,-60,130,-150),(170,90,160,-50),(-40,130,-70,10),(60,140,80,20)]
    for i,(ex,ey,qx,qy) in enumerate(fr):
        ex*=s;ey*=s;qx*=s;qy*=s
        c=TEAL if i%2 else TEALL
        A(f'<path d="M{cx} {cy} Q{cx+qx} {cy+qy} {cx+ex} {cy+ey} Q{cx+qx*0.55} {cy+qy*0.35} {cx} {cy} Z" fill="{c}" {o}/>')
    A(f'<circle cx="{cx}" cy="{cy}" r="{14*s}" fill="#8A5A34" {o4}/>')
palm(770,430,0.85)
palm(985,360,1.0,trunk=(960,1480))
# facade
A(f'<polygon points="-10,520 900,520 900,1480 -10,1480" fill="{CREAM}" {o}/>')
A(f'<polygon points="-10,520 900,520 900,640 -10,640" fill="{TEAL}" {o}/>')
A(f'<rect x="-10" y="596" width="910" height="16" fill="{GOLD}"/>')
# canopy (low angle: underside visible)
A(f'<polygon points="150,640 930,640 930,720 150,720" fill="{CORAL}" {o}/>')
A(f'<polygon points="150,720 930,720 880,790 215,790" fill="{CORALD}" {o}/><polygon points="150,720 930,720 880,790 215,790" fill="url(#ht)"/>')
# facade shadow under canopy
A(f'<polygon points="-10,640 150,640 150,720 215,790 215,860 -10,860" fill="{CREAMD}" fill-opacity="0"/>')
# interior
A('<g clip-path="url(#door)">')
A(f'<rect x="300" y="790" width="480" height="690" fill="#FFF6DC"/>')
VPx,VPy=540,1240
def L(u,v):  # left wall
    x=300+185*u; yt=790+350*u; yb=1480-185*u; return x, yt+(yb-yt)*v
def R(u,v):
    x,y=L(u,v); return 1080-x,y
A(f'<polygon points="300,790 780,790 595,1140 485,1140" fill="{CREAM}" {o4}/>')  # ceiling
for i in range(1):
    u0=1-(0.62**i); u1=u0+0.10*(0.62**i)
    y0=790+350*u0; y1=790+350*u1; hw0=240-185*u0; hw1=240-185*u1
    A(f'<polygon points="{540-hw0*0.35},{y0} {540+hw0*0.35},{y0} {540+hw1*0.35},{y1} {540-hw1*0.35},{y1}" fill="#FFFFFF" {o4}/>')
A(f'<polygon points="300,1480 780,1480 595,1295 485,1295" fill="{GOLDL}" {o4}/>')  # floor
A(f'<polygon points="420,1480 660,1480 566,1295 514,1295" fill="#FFF1C4"/>')
A(f'<rect x="485" y="1140" width="110" height="155" fill="{TEAL}" {o4}/>')
for k in range(3):
    A(f'<rect x="{492+k*33}" y="1175" width="28" height="118" fill="{[CORAL,GOLD,TEALL][k]}" {o4}/>')
for W in (L,R):
    pts=[W(0,0),W(1,0),W(1,1),W(0,1)]
    A(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{TEAL}" {o4}/>')
    rows=5; v0,v1=0.10,0.93
    us=[1-(0.72**i) for i in range(0,12)]
    us=[u/us[-1] for u in us]
    for r in range(rows):
        va=v0+(v1-v0)*r/rows; vb=v0+(v1-v0)*(r+1)/rows
        for c in range(len(us)-1):
            ua,ub=us[c],us[c+1]
            n=3 if c<4 else (2 if c<8 else 1)
            for j in range(n):
                a=ua+(ub-ua)*j/n; b=ua+(ub-ua)*(j+1)/n
                top=va+(vb-va)*(0.22+0.2*random.random())
                q=[W(a,top),W(b,top),W(b,vb-0.012),W(a,vb-0.012)]
                A(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in q)}" fill="{random.choice(PROD)}" stroke="{INK}" stroke-width="{3 if c<6 else 2}" stroke-linejoin="round"/>')
        q=[W(0,vb-0.012),W(1,vb-0.012),W(1,vb),W(0,vb)]
        A(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in q)}" fill="{CREAM}" stroke="{INK}" stroke-width="3"/>')
# right wall in shadow
pts=[R(0,0),R(1,0),R(1,1),R(0,1)]
A(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{TEALD}" fill-opacity=".28"/>')
A('</g>')
A(f'<rect x="300" y="790" width="480" height="690" fill="none" {o}/>')
# glass sliding panels
for x in (215,780):
    A(f'<rect x="{x}" y="790" width="85" height="690" fill="#9ED6CF" {o}/>')
    A(f'<polygon points="{x+10},1100 {x+75},960 {x+75},1030 {x+10},1170" fill="#DDF3EC"/><polygon points="{x+10},1230 {x+75},1090 {x+75},1115 {x+10},1255" fill="#DDF3EC"/>')
    A(f'<path d="M{x+42} 1470 q-6 -150 6 -230" fill="none" stroke="{TEAL}" stroke-width="8" stroke-opacity=".5"/>')
    A(f'<path d="M{x+48} 1240 q-30 -40 -40 -10 M{x+48} 1240 q25 -45 35 -5 M{x+48} 1240 q0 -50 -15 -55" fill="none" stroke="{TEAL}" stroke-width="9" stroke-opacity=".5" stroke-linecap="round"/>')
# door frame top bar
A(f'<rect x="205" y="770" width="670" height="26" fill="{TEALD}" {o}/>')
# ground
A(f'<polygon points="-10,1480 1090,1480 1090,1930 -10,1930" fill="{CREAMD}" {o}/>')
A(f'<polygon points="300,1480 780,1480 800,1530 280,1530" fill="{TEAL}" {o4}/>')  # doormat
A(f'<polygon points="-10,1560 1090,1560 1090,1930 -10,1930" fill="#EBD9AE"/>')
for x in (900,):
    A(f'<line x1="900" y1="1480" x2="1090" y2="1700" {o4}/>')
A(f'<line x1="-10" y1="1480" x2="1090" y2="1480" {o}/>')
# cast shadow
sh="M450 1800 L665 1808 L1090 1660 L1090 1585 L800 1560 Z"
A(f'<path d="{sh}" fill="{TEALD}" fill-opacity=".55"/><path d="{sh}" fill="url(#ht)"/>')
# CART
A(f'<path d="M650 1400 L640 1500 M800 1400 L812 1500 M640 1470 L812 1470" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>')
A(f'<path d="M650 1400 L640 1500 M800 1400 L812 1500 M640 1470 L812 1470" fill="none" stroke="#C9D3D6" stroke-width="7" stroke-linecap="round"/>')
for x in (640,812):
    A(f'<circle cx="{x}" cy="1512" r="17" fill="{HAIR}" {o4}/><circle cx="{x}" cy="1512" r="5" fill="#C9D3D6"/>')
A(f'<polygon points="612,1232 838,1232 808,1405 642,1405" fill="#E9F1EE" fill-opacity=".55" {o}/>')
for i in range(1,9):
    t=i/9; xa=612+226*t; xb=642+166*t
    A(f'<line x1="{xa}" y1="1232" x2="{xb}" y2="1405" stroke="{INK}" stroke-width="3.5"/>')
for i in range(1,5):
    t=i/5; y=1232+173*t; A(f'<line x1="{612+30*t}" y1="{y}" x2="{838-30*t}" y2="{y}" stroke="{INK}" stroke-width="3.5"/>')
A(f'<polygon points="838,1232 862,1200 836,1375 808,1405" fill="#C9D3D6" fill-opacity=".7" {o4}/>')
A(f'<line x1="598" y1="1222" x2="852" y2="1222" stroke="{INK}" stroke-width="26" stroke-linecap="round"/><line x1="598" y1="1222" x2="852" y2="1222" stroke="{TEALL}" stroke-width="13" stroke-linecap="round"/>')
# WOMAN
# right leg (back, heel lifted)
A(f'<path d="M545 1330 L658 1322 Q668 1440 648 1540 Q665 1640 662 1722 L592 1722 Q575 1620 566 1535 Z" fill="{JEAND}" {o}/>')
A(f'<path d="M590 1716 L664 1716 Q680 1770 656 1806 L612 1806 Q584 1772 590 1716 Z" fill="#FFFFFF" {o}/>')
A(f'<path d="M604 1752 Q634 1740 664 1756 Q668 1790 654 1803 L614 1803 Q600 1784 604 1752 Z" fill="#B9C2C6" {o4}/>')
# left leg (planted)
A(f'<path d="M436 1322 L552 1332 Q552 1440 544 1530 Q538 1650 530 1740 L456 1740 Q446 1640 448 1530 Q432 1430 436 1322 Z" fill="{JEAN}" {o}/>')
A(f'<path d="M512 1336 L552 1332 Q552 1440 544 1530 Q538 1650 530 1740 L504 1740 Q514 1560 512 1336 Z" fill="{JEAND}"/>')
A(f'<path d="M470 1370 q28 12 56 0 M600 1368 q24 10 44 -2" fill="none" {o4}/>')
A(f'<path d="M452 1736 L534 1736 Q548 1790 524 1800 L462 1800 Q438 1790 452 1736 Z" fill="#FFFFFF" {o}/>')
A(f'<path d="M448 1780 Q493 1792 540 1780" fill="none" {o4}/><path d="M484 1740 v30 M502 1740 v30" fill="none" stroke="{CORAL}" stroke-width="5"/>')
# arms (behind torso)
A(f'<path d="M434 1108 Q392 1170 398 1262 Q404 1296 440 1290 L478 1270 L472 1112 Z" fill="{CORAL}" {o}/>')
A(f'<path d="M640 1100 Q700 1120 712 1190 L722 1232 Q700 1252 672 1240 L640 1200 Z" fill="{CORALD}" {o}/>')
A(f'<ellipse cx="704" cy="1226" rx="24" ry="18" fill="{SKIN}" {o4}/>')
# torso
T="M428 1118 Q438 1082 502 1074 L590 1074 Q656 1082 670 1118 Q676 1230 660 1336 Q548 1356 436 1334 Q420 1230 428 1118 Z"
A(f'<path d="{T}" fill="{CORAL}" {o}/>')
TS="M606 1076 Q656 1084 670 1118 Q676 1230 660 1336 Q630 1343 596 1346 Q622 1230 606 1076 Z"
A(f'<path d="{TS}" fill="{CORALD}"/><path d="{TS}" fill="url(#ht)"/>')
A(f'<path d="{T}" fill="none" {o}/>')
A(f'<path d="M548 1090 L548 1335 M436 1300 Q548 1322 660 1302" fill="none" {o4}/>')
A(f'<path d="M500 1074 Q548 1100 592 1074 L592 1062 L500 1062 Z" fill="{CREAM}" {o4}/>')  # collar
# neck + head
A(f'<rect x="520" y="1030" width="52" height="46" fill="{SKIN}" {o4}/>')
A(f'<path d="M598 985 Q622 990 618 1020 Q612 1046 588 1044 Z" fill="{SKIN}" {o4}/>')  # cheek/ear 3/4
A(f'<ellipse cx="545" cy="988" rx="68" ry="72" fill="{HAIR}" {o}/>')
A(f'<path d="M490 960 Q510 925 560 922" fill="none" stroke="#5A4F66" stroke-width="9" stroke-linecap="round"/>')
A(f'<path d="M524 1040 Q500 1110 520 1190 Q545 1215 560 1180 Q580 1110 566 1040 Z" fill="{HAIR}" {o}/>')
A(f'<path d="M534 1070 Q522 1120 534 1175" fill="none" stroke="#5A4F66" stroke-width="7" stroke-linecap="round"/>')
A(f'<rect x="520" y="1030" width="50" height="18" rx="8" fill="{GOLD}" {o4}/>')
A('</svg>')
open('escena.svg','w').write("\n".join(S))
