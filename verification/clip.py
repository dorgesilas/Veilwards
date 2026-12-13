from subprocess import run
from pathlib import Path
import os
os.environ['XDG_CACHE_HOME']=str(Path('../cache').resolve())
def title(label,x,y,color='f6edd8',size=20,extra=''):
 return f"drawtext=expansion=none:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='{label}':x={x}:y={y}:fontsize={size}:fontcolor=0x{color}{extra}"
cmd=['ffmpeg','-loglevel','error','-y']
for model in ['before','after']:cmd+=['-framerate','12','-i',f'film/{model}%03d.png']
layers=[f'[{i}:v]crop=658:500:0:0,setsar=1,pad=666:500:4:0:0x102029[v{i}]' for i in range(2)]
filters=['hstack=2','pad=1340:610:4:52:0x102029']
for i,s in enumerate(['P03     /     Accepted','P04     /     Refined']):
 filters.append(title(s,f'{337+666*i}-tw/2',16,'70e1cf' if i==1 else 'f6edd8'))
for s,a,b in [("Vanguard     /     Idle",0,6),("Vanguard     /     March",7,29),("Lancer     /     Idle",30,36),("Lancer     /     March",37,59),("Combat     /     0.6x speed",60,83)]:
 filters.append(title(s,20,572,extra=f":enable='between(n,{a},{b})'"))
filters.append(title('VEILWARDS    /    114%','w-tw-20',572,'a4c3cf',18))
layers.append('[v0][v1]'+','.join(filters))
run(cmd+['-filter_complex',';'.join(layers),'-frames:v','84','-c:v','libx264','-threads','2','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','../polish-delivery/Infantry-P04.mp4'],check=True)
