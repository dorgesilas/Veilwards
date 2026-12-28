from check import *
from PIL import Image,ImageDraw,ImageFont
import io,subprocess
tag=sys.argv[1]
extra="""
const filmCanvas=document.createElement('canvas');
filmCanvas.width=360;filmCanvas.height=240;
window.startFilm=cp=>{
 rng=51;resetMiniatures(false,true);
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 trainingPlacementArmed=true;
 trainingSpawnAt(7,cp!==2?3:8);trainingSpawnAt(10,8);
 trainingPlacementArmed=false;
 chosenRole='vanguard';
 if(cp===2) attackDummy(state.enemies[0]);
 chosenRole='lancer';
 if(cp===2) miniatureOrder({type:'move',x:10,z:8});
 Object.assign(cameraRig,{x:-.5,z:-.6,yaw:cp===3?1.22:.15,span:CAMERA_DEFAULT_SPAN});
};
window.shot=([cp,i])=>{
 if(cp!==2)for(const e of state.enemies)e.z=5-(i<12||i>=55?3.95:e.x===7?1.9:2.9);
 if(cp===2&&i===85)attackDummy(state.enemies[1]);
 miniatureStep(.04);prepareIndividualVisuals(state.time);
 if(i%2===0)return;
 render();
 const ctx=filmCanvas.getContext('2d');
 for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(360-layer.width)/2,(240-layer.height)/2);
 return [filmCanvas.toDataURL().split(',')[1],state.squads.map(s=>s.mainActionCount)];
};
"""
cp=int(sys.argv[2])
out=Path('dist')/(tag+str(cp));out.mkdir(exist_ok=True)
timeframes=range(76 if cp!=2 else 204)
with sync_playwright() as pw:
 b=launch(pw)
 for n,f in enumerate([A,next(Path('dist').glob('*'+('Adaptive' if tag=='CP2' else tag)+'*html'))]):
  p=page(b,f,extra)
  p.evaluate('startFilm',cp)
  for i in timeframes:
   shot=p.evaluate('shot',[cp,i])
   if not shot:continue
   if cp!=2:assert shot[1]==[0,0]
   (out/f'{n}-{i}.png').write_bytes(base64.b64decode(shot[0]))
   (out/f'{n}-{i}.txt').write_text(str(shot[1]))
  p.close()
movie=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x324','-r','25/2','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',str(out/f'trial{cp}.mp4')],stdin=subprocess.PIPE)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
for i in timeframes[1::2]:
 frame=Image.new('RGB',(720,324),'#111c25');draw=ImageDraw.Draw(frame)
 title='Guard only   ·   targets enter and withdraw' if cp!=2 else 'Vanguard direct   /   Spearman Move then Attack at 3.40 s'
 draw.text((12,5),title,font=font,fill='white')
 draw.text((630,5),f'{(i+1)*.04:.2f} s   1×',font=font,fill='#fed381')
 for n,label in enumerate(['A    A08','B    '+tag]):
  frame.paste(Image.open(out/f'{n}-{i}.png'),(360*n,53))
  draw.text((360*n+12,30),label,font=font,fill=['#99ccff','#91eece'][n])
  actions=(out/f'{n}-{i}.txt').read_text()
  assert actions==(out/f'0-{i}.txt').read_text()
  draw.text((360*n+12,299),'Main actions   '+actions,font=font,fill='white')
 movie.stdin.write(frame.tobytes())
movie.stdin.close()
assert movie.wait()==0
