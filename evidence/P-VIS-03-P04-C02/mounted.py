from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).parent
out=Image.new('RGB',(1440,1560),'#132334')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
draw=ImageDraw.Draw(out)
for j,k in enumerate(['solo','backup']):
 for i,t in enumerate(['P04-C01','P04-C02']):
  y=(j*2+i)*390
  for idx,label in enumerate(['Front','Side','Oblique']):
   x=480*idx
   draw.text((x+18,y+1),('Knight' if j==0 else 'Archer Backup')+'    /    '+t+'    /    '+label,font=f,fill=['#c2cfdb','#7aebdf'][i])
   data=Path('dist',t+'-'+k+str(idx)+'.rgb').read_bytes()
   out.paste(Image.frombytes('RGB',(480,360),data),(x,y+30))
out.save(D/'Riders.jpg',quality=94,subsampling=0)
