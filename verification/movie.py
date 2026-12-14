from pathlib import Path
import os,subprocess as sp
os.environ['XDG_CACHE_HOME']=str(Path('../cache').resolve())
def label(s,x,y,size=20,c='e7eee8',etc=''):
 return f"drawtext=expansion=none:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='{s}':x={x}:y={y}:fontsize={size}:fontcolor=0x{c}{etc}"
# One second per 60 simulation ticks. The final two seconds repeat the isolated views.
seq=Path('sequence');seq.mkdir(exist_ok=True)
for model in ['before','after']:
 for i in range(120):
  src=Path('solo' if i<40 or i>=80 else 'film')/f'{model}{i%80:03d}.png'
  assert src.is_file()
  dst=seq/f'{model}{i:03d}.png'
  if not dst.exists():dst.symlink_to(src.resolve())
cmd=['ffmpeg','-loglevel','error','-y']
for m in ['before','after']:cmd+=['-framerate','20','-i',f'sequence/{m}%03d.png']
layers=[f'[{i}:v]crop=658:500:0:0,setsar=1,pad=666:500:4:0:0x102029[v{i}]' for i in range(2)]
filters=['hstack=2','pad=1340:610:4:52:0x102029']
for i,s in enumerate(['P04     /     Reviewed','P04 C01     /     Compact']):
 filters.append(label(s,f'{337+666*i}-tw/2',16,22,'70e1cf' if i else 'f6edd8'))
for i,s in enumerate(['Gesture replay    /    Standing','Gesture replay    /    Full gait','Live    /    Melee','Live    /    Move order during melee','Replay    /    Standing','Replay    /    Full gait']):
 filters.append(label(s,22,572,etc=f":enable='between(n,{20*i},{20*i+19})'"))
filters.append(label('VANGUARD    /    114%    /    Normal speed','w-tw-22',572,18,'a4c3cf'))
layers.append('[v0][v1]'+','.join(filters))
sp.run(cmd+['-filter_complex',';'.join(layers),'-frames:v','120','-c:v','libx264','-threads','2','-crf','15','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','../arc-delivery/Vanguard-P04-C01.mp4'],check=True)
