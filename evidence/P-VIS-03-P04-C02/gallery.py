"""Pair the original software submissions. Input rows run at 25 frames/s."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import subprocess
D=Path(__file__).parent
tags=['P04-C01','P04-C02']
def frame(tag,k):
 return Image.frombytes('RGB',(480,360),Path('dist',tag+'-'+k+'.rgb').read_bytes())
def font(size):
 return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
for role,title,labels in [
 ('archer','Wren',['Carry','Draw','Release','Return']),
 ('lancer','Kael',['Carry','Heavy thrust','Guard','Light 1','Light 2','Recovery']),
 ('vanguard','Bran',['Rest','Load','Chop','Drive']),
 ('healer','Mira',['Rest','Lift','Cast','Return']),
 ('mount','Knights',['Front','Side','Oblique','Field'])]:
 mounts=role=='mount'
 w,h=(480,360) if mounts else (264,228)
 width=160+w*(2 if mounts else 6)+28
 image=Image.new('RGB',(width,98+len(labels)*(h+9)), '#132334')
 draw=ImageDraw.Draw(image)
 draw.text((16,16), title, font=font(26),fill='#ffcf80')
 for j,view in enumerate(['Same field'] if mounts else ['Front','Side','Oblique']):
  for v,tag in enumerate(tags):
   x=160+w*(2*j+v)+j*9
   draw.text((x,55),view+'  /  '+tag[-3:],font=font(19),fill=['#c2cfdb','#7aebdf'][v])
   for i,label in enumerate(labels):
    y=88+i*(h+9)
    if not j and not v:draw.text((15,y+12),label,font=font(20),fill='#c2cfdb')
    k=('field' if i==3 else 'mount'+str(i)) if mounts else role+str(i)+'-'+str(j)
    shot=frame(tag,k)
    if not mounts:shot=shot.crop((48,16,432,348)).resize((w,h),Image.Resampling.LANCZOS)
    image.paste(shot,(x,y))
 image.save(D/(title+'.jpg'),quality=94,subsampling=0)
if __import__("os").environ.get("STILLS"): raise SystemExit
cmd=['ffmpeg','-v','error','-y']
for tag in tags:
 cmd+=['-f','rawvideo','-pix_fmt','rgb24','-s','480x360','-r','25','-i','dist/'+tag+'-review.rgb']
fx='[0:v][1:v]hstack,pad=960:410:0:50:color=0x132334,drawtext=text=C01:x=22:y=13:fontsize=22:fontcolor=white,drawtext=text=C02:x=502:y=13:fontsize=22:fontcolor=0x7aebdf'
for label,a,b in [('Wren',0,35),('Kael',36,110),('Bran',111,185),('Mira',186,221),('Bran  /  crossing targets',222,257)]:
 fx+=f",drawtext=text='{label}':x=w-tw-20:y=13:fontsize=21:fontcolor=0xffcf80:enable='between(n,{a},{b})'"
subprocess.run(cmd+['-filter_complex',fx,'-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(D/'comparison.mp4')],check=True)
