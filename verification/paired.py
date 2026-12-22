import json,subprocess,sys
from pathlib import Path
out=Path('../found-delivery/views')
for kind in sys.argv[1:]:
 data=[json.load(open('log/'+kind+'-'+tag+'.json')) for tag in ['c02','c03']]
 cmd=['ffmpeg','-v','error','-y']
 for j,(tag,rows) in enumerate(zip(['c02','c03'],data)):
  assert all(abs(q['sim']-p['sim']-.06)<1e-6 for p,q in zip(rows,rows[1:]))
  turn=next((i for i,r in enumerate(rows) if r.get('goal',{}).get('z')==5),None)
  end=next(i for i,r in enumerate(rows) if r['route']==0)
  print(kind,tag,len(rows),turn,end,rows[-1]['anchor'],rows[-1]['off'],rows[-1]['gait'])
  cmd+=['-framerate','50/3','-i','views/'+kind+'-'+tag+'-%d.png']
 title='pad=ceil(iw/2)*2:ceil(ih/2)*2+36:0:36:color=0x10232d,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:x=14:y=6:fontsize=20:fontcolor=white:text='
 graph='[0:v]'+title+'C02  100 + 115[p];[1:v]'+title+'C03  85 + 125[q];[p][q]hstack=inputs=2,fps=50,format=yuv420p'
 subprocess.run(cmd+['-filter_complex',graph,'-threads','2','-crf','14','-movflags','+faststart',str(out/(kind+'-pair.mp4'))],check=True)
