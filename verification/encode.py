import subprocess as sp,os
os.environ['XDG_CACHE_HOME']=os.path.abspath('../cache')
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def title(s,x,y,c='eaf0f2',size=19,condition=''):
 return f"drawtext=fontfile={f}:expansion=none:text='{s}':x={x}:y={y}:fontsize={size}:fontcolor=0x{c}"+condition
cmd=['ffmpeg','-loglevel','error','-y']
for p in ['c01','p05']:cmd+=['-framerate','20','-i',f'frames/{p}-%03d.png']
filters=';'.join(f'[{i}:v]crop=648:420:0:0,setsar=1,pad=656:420:4:0:0x10232c[v{i}]'for i in [0,1])
layers=['hstack=2','pad=1320:522:4:50:0x10232c',title('P04-C01    /    Compact','332-tw/2',15),title('P05    /    Silhouettes','988-tw/2',15,'83edcf')]
for lo,hi,name in [(0,29,'01     March   /   Three regiments'),(30,59,'02     Melee   /   Vanguard'),(60,99,'03     Volley   /   Archer draw and recovery')]:
 layers.append(title(name,16,486,condition=f":enable='between(n,{lo},{hi})'"))
layers.append(title('Live training     /     114%     /     Normal speed','w-tw-18',486,'b8d2d7',17))
sp.run(cmd+['-filter_complex',filters+';[v0][v1]'+','.join(layers),'-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-threads','2','-movflags','+faststart','../p5-delivery/P05-motion.mp4'],check=True)
