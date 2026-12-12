from pathlib import Path
from subprocess import run
import json,os
os.environ['XDG_CACHE_HOME']=str(Path('../cache').resolve())
folder=Path('motion')
names=['original','c01','c02']
fr=[]
for kind,n in [('idle',25),('walk',48),('fight',48)]:
 for i in range(n):
  fr.extend([(kind,i)]*(12 if kind=='idle' and i in [0,12,24] else 1))
for model in names:
 d=folder/model
 d.mkdir(exist_ok=True)
 for f,(k,i) in enumerate(fr):
  l=d/f'{f:03d}.png'
  if not l.exists():l.symlink_to(f'../{k}-{model}{i:03d}.png')
def title(label,x,y,color='f6edd8',size=20,extra=''):
 return f"drawtext=expansion=none:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='{label}':x={x}:y={y}:fontsize={size}:fontcolor=0x{color}{extra}"
cmd=['ffmpeg','-loglevel','error','-y']
for model in names:cmd+=['-framerate','12','-i',f'motion/{model}/%03d.png']
layers=[f'[{i}:v]scale=496:450:force_original_aspect_ratio=increase,crop=496:450,setsar=1,pad=504:450:4:0:0x102029[v{i}]' for i in range(3)]
filters=['hstack=3','pad=1520:560:4:52:0x102029']
for i,s in enumerate(['Original   /   Procedural','C01   /   Soldier','C02   /   Figurine     114%']):
 filters.append(title(s,f'{256+504*i}-tw/2',16,'70e1cf' if i==2 else 'f6edd8'))
for s,a,b in [('Standby     /     Vanguard and Lancer',0,57),('March     /     Vanguard',58,81),('March     /     Lancer',82,105),('Combat     /     Vanguard',106,129),('Combat     /     Lancer',130,153)]:
 filters.append(title(s,24,522,extra=f":enable='between(n,{a},{b})'"))
filters.append(title('VEILWARDS     /     P-VIS-02-P01-C02','w-tw-24',522,'a4c3cf',18))
layers.append('[v0][v1][v2]'+','.join(filters))
run(cmd+['-filter_complex',';'.join(layers),'-frames:v',str(len(fr)),'-c:v','libx264','-threads','4','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','../fig-delivery/Infantry-C02.mp4'],check=True)
