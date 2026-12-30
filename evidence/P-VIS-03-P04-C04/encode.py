from pathlib import Path
import subprocess,json
D=Path(__file__).parent
for name,s,e,fps,title in [('field',0,150,25,'Mixed Warbands    /    field camera'),('bow',150,300,25,'Wren’s bowman    /    1'),('double',300,450,25,'Kael    /    4'),('guard',450,530,25,'Hold    /    sword 3'),('march',0,80,40,'March    /    finish'),('plant',80,160,40,'Attack    /    plant'),('regiment',0,150,25,'Regiment    /    4')]:
 pair=['mixed5','mixed7'] if name=='regiment' else ['P04-C03','P04-C04']
 params=['ffmpeg','-nostdin','-loglevel','error','-y','-filter_complex_threads','1']
 for tag in pair:
  source="angles" if fps==40 else "film"
  data=list(map(json.loads,(D/(tag+'-'+source+'.jsonl')).open()))
  assert len(data)>=e and all(x[0]==name for x in data[s:e])
  params+=['-skip_initial_bytes',str(s*320*240*3),'-f','rawvideo','-pix_fmt','rgb24','-s','320x240','-r',str(fps),'-i','dist/'+tag+('-angles.rgb' if fps==40 else '-film7.rgb')]
 font='drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=white:fontsize=19:y=14'
 fx=f"[0:v][1:v]hstack,scale=1280:480:flags=neighbor,pad=1280:530:0:50:color=0x101e2b,{font}:x=24:text='C03    •    reviewed',{font}:x=(w-tw)/2:text='{title}',{font}:x=w-tw-24:text='C04    •    footwork'"
 if fps==40:fx+=f",{font}:x=30:y=h-36:text='Order accepted':enable='between(n,19,49)'"
 subprocess.run(params+['-filter_complex',fx,'-frames:v',str(e-s),'-c:v','libx264','-threads','1','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',str(D/(name+'.mp4'))],check=True)
