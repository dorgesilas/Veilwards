"""Record WebGL playback at one rendered frame per 40 ms step."""
from observe import *
from PIL import Image,ImageDraw,ImageFont
import io,subprocess
script=seed+base.script()+"""
const clip=document.createElement('canvas');
clip.width=320;clip.height=240;
const ctx=clip.getContext('2d');
function captureFrame(){
 miniatureStep(.04);
 Object.assign(cameraRig,{x:4-9,z:8-6.86,yaw:.15,span:16.6});
 render();
 for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(clip.width-layer.width)/2,(clip.height-layer.height)/2);
 return [state.time,Array.from({length:5},(_,j)=>read(miniKits.vanguard.body,j)),clip.toDataURL().split(',')[1]];
}
"""
frames=Path('dist/clip')
frames.mkdir(exist_ok=True)
with browser():
 for n,tag in [(6,'B'),(7,'C')]:
  p,js=lab.open_page(source(n),(640,480),script=script)
  rows=json.load(gzip.open(Path('dist/sealed/40')/('vanguard-rest45'+tag+'.gz')))
  steps=cases['vanguard-rest45'][:1]+[(base.go(4,8),83)]
  js('rng=51;runSteps('+json.dumps(steps)+');true')
  for i in range(84,174):
   t,poses,data=js('captureFrame()')
   assert t==rows[i]['t'] and poses==[m['root'] for m in rows[i]['members']],(n,i)
   (frames/f'{n}-{i}.png').write_bytes(base64.b64decode(data))
   if i%10==0:print(n,i,flush=True)
  p.close()
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for i in range(84,174):
 sheet=Image.new('RGB',(648,306),'#112235')
 d=ImageDraw.Draw(sheet)
 for n,x,title in [(6,0,'A   /   C06'),(7,328,'B   /   C07')]:
  sheet.paste(Image.open(frames/f'{n}-{i}.png'),(x,32))
  d.text((x+12,7),title,font=font)
 d.text((12,280),f'Vanguard     /     1×     /     RTS     /     {(i-104)*.04:+.2f} s from arrival',font=font)
 sheet.save(frames/f'frame{i}.png')
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','25','-start_number','84','-i',str(frames/'frame%d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',str(dst/'arrival.mp4')],check=True)
