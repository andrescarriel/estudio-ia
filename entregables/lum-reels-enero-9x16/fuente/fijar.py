"""Congela zonas del clip con la imagen fija original (corrige deriva de fondo de Wan, sin costo).
Uso: python3 fijar.py <imagen.png> <clip.mp4> <salida.mp4> x0,y0,x1,y1 [x0,y0,x1,y1 ...]   (coordenadas en 1080x1920)"""
import sys,subprocess,tempfile,os
from PIL import Image,ImageDraw,ImageFilter
img,clip,out,*rects=sys.argv[1:]
W,H=480,832
m=Image.new("L",(W,H),0); d=ImageDraw.Draw(m)
for r in rects:
    x0,y0,x1,y1=[float(v) for v in r.split(",")]
    d.rectangle([x0*W/1080,y0*H/1920,x1*W/1080,y1*H/1920],fill=255)
m=m.filter(ImageFilter.GaussianBlur(4))
t=tempfile.mkdtemp()
st=Image.open(img).convert("RGB").resize((W,H),Image.LANCZOS); st.putalpha(m); st.save(os.path.join(t,"s.png"))
subprocess.run(["ffmpeg","-v","error","-y","-i",clip,"-i",os.path.join(t,"s.png"),"-filter_complex","[0][1]overlay=0:0:format=auto","-c:v","libx264","-crf","16","-pix_fmt","yuv420p",out],check=True)
