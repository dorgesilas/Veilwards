from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).parent
def canvas(w,h):
 global im,draw
 im=Image.new('RGB',(w,h),'#101e2b')
 draw=ImageDraw.Draw(im)
def label(x,y,s,n=19,c='#ebf6ff'):
 draw.text((x,y),s,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n),fill=c)
roles=['vanguard','archer','healer','lancer']
names=['Bran','Wren','Mira','Kael']
labels=['Carry','Load','Peak','Strike','Follow','Return','March order','March']
def get(r,n,j,v):
 alt='alt-' if (r=='healer' and n<6 or r=='archer' and n==6) else ''
 return Image.frombytes('RGB',(400,300),Path(f'dist/P04-C0{v}-{r}-{alt}{n}-{j}.rgb').read_bytes())
for r,name in zip(roles,names):
 canvas(145+4*816,110+8*298)
 label(18,12,name+'    /    Training Solo',29)
 label(510,20,'C02 on the left     •     C03 on the right     /     same frame and camera',20,'#69dcc6')
 for j,angle in enumerate(['Front','Left profile','Oblique','Right profile']):
  x=145+j*816
  for v in [2,3]:label(x+8+(v-2)*400,63,angle+'   C0'+str(v),19,'#fbd59c' if v==2 else '#69dcc6')
  for n,s in enumerate(labels):
   y=98+n*298
   label(12,y+132,'Release' if n==3 and r in ['archer','healer'] else s,18)
   for v in [2,3]:
    tile=get(r,n,j,v).crop((0,0,400,296))
    im.paste(tile,(x+(v-2)*401,y))
 im.save(D/(name+'.png'))
canvas(140+4*350,110+8*150)
label(18,12,'Field camera   /   span 17',27)
label(480,18,'Matched crops at source scale    •    C02 left, C03 right',20,'#69dcc6')
for i,r in enumerate(roles):
 x=140+i*350
 label(x,62,names[i],22)
 for n,s in enumerate(labels):
  y=100+n*150
  label(12,y+60,s,17)
  for v in [2,3]:im.paste(get(r,n,4,v).crop((116,76,284,224)),(x+169*(v-2),y))
im.save(D/'Field.png')
