from pathlib import Path
import json,math,subprocess,shutil
v=Path('views')
out=Path('../par-delivery')
def frames(tag):
 return sorted(int(p.stem.split('-')[-1]) for p in v.glob(f'rts-{tag}-*.png'))
def video(files,name,fps,filter):
 script=Path(name+'.txt')
 script.write_text(''.join("file '"+str(f)+"'\n" for f in files))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-r',str(fps),'-i',str(script),'-vf',filter+',pad=ceil(iw/2)*2:ceil(ih/2)*2','-threads','2','-preset','fast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'views'/name)+'.mp4'],check=True)
def gallery():
 ticks=frames('c01')
 assert len(ticks)==27 and ticks==frames('c02')
 stats={}
 for tag in ['c01','c02']:
  rows=json.loads(Path('log/'+tag+'-straight.json').read_text())['rows']
  stats[tag]={}
  for i in ticks:
   arr=stats[tag][i]=[]
   for a,b in zip(rows[i-1]['leaders'],rows[i]['leaders']):
    dist=lambda k:math.dist(a['marks'][k],b['marks'][k])
    arr.append([math.remainder(b['phase']-a['phase'],math.tau),dist('root'),dist('head'),max(dist('left'),dist('right')),dist('peer'),dist('banner')])
  video([v/f'rts-{tag}-{max(t for t in ticks if t<=i)}.png' for i in range(104,145)],tag,60,'pad=iw:ih+36:0:36:color=0x10232d,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='+tag.upper()+':x=14:y=6:fontsize=20:fontcolor=white')
 (out/'steps.js').write_text('const samples='+json.dumps(stats)+';')
 for f in v.glob('*.png'):
  if not f.name.startswith('live'):shutil.copy(f,out/'views')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(out/'views/c01.mp4'),'-i',str(out/'views/c02.mp4'),'-filter_complex','hstack=inputs=2','-threads','2','-crf','14','-movflags','+faststart',str(out/'views/arrival.mp4')],check=True)
def live(tag):
 rows=json.loads(Path('log/live-'+tag+'.json').read_text())
 print(tag,len(rows),rows[0],rows[-1])
 files=[]
 for i,r in enumerate(rows):
  sec=(rows[i+1]['t']-r['t'])/1000 if i+1<len(rows) else .25
  files.extend([v/f'live-{tag}-{i}.png']*max(1,round(sec*30)))
 video(files,'live-'+tag,30,'setsar=1')
if __name__=='__main__':
 gallery()
 for t in ['c01','c02']:live(t)
