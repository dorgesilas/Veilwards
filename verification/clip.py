from subprocess import run
from pathlib import Path
import os
os.environ['XDG_CACHE_HOME']=str(Path('../cache').resolve())
def title(label,x,y,color='f6edd8',size=20,extra=''):
 return f"drawtext=expansion=none:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='{label}':x={x}:y={y}:fontsize={size}:fontcolor=0x{color}{extra}"
cmd=['ffmpeg','-loglevel','error','-y']
for model in ['before','after']:cmd+=['-framerate','12','-i',f'motion/{model}%03d.png']
layers=[f'[{i}:v]crop=498:450:0:0,setsar=1,pad=506:450:4:0:0x102029[v{i}]' for i in range(2)]
filters=['hstack=2','pad=1020:560:4:52:0x102029']
for i,s in enumerate(['P02 C02     /     Reviewed','P02 C03     /     Stable rest']):
 filters.append(title(s,f'{257+506*i}-tw/2',16,'70e1cf' if i==1 else 'f6edd8'))
for s,a,b in [('Live    /    Standby',0,9),('Live    /    Start and march',10,33),('Live    /    Arrival and rest',34,53),('Live    /    Turn and move',54,73),('Live    /    Melee     ·     0.6x speed',74,97),('Gesture replay    /    Stationary',98,121),('Gesture replay    /    Marching',122,145)]:
 filters.append(title(s,20,522,extra=f":enable='between(n,{a},{b})'"))
filters.append(title('VEILWARDS    /    114%','w-tw-20',522,'a4c3cf',18))
layers.append('[v0][v1]'+','.join(filters))
run(cmd+['-filter_complex',';'.join(layers),'-frames:v','146','-c:v','libx264','-threads','2','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','../steady-delivery/Vanguard-P02-C03.mp4'],check=True)
