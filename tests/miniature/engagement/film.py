"""Capture original Training layers at 25 simulation frames per second."""
import check as test
from PIL import Image,ImageDraw,ImageFont
import io,subprocess
test.hook+="""
const filmCanvas=document.createElement('canvas');
filmCanvas.width=400;filmCanvas.height=280;
const filmCtx=filmCanvas.getContext('2d');
window.shot=i=>{
 const row=tick(i,.04);
 const x=lanes[chosenRole];
 Object.assign(cameraRig,{x:x-9,z:7.25-6.86,yaw:.15,span:CAMERA_DEFAULT_SPAN});
 render();
 for(const layer of [canvas,fxLayer])
  filmCtx.drawImage(layer,(400-layer.width)/2,(280-layer.height)/2);
 return [row.d,filmCanvas.toDataURL().split(',')[1]];
};
"""
folder=test.Path('dist/film')
folder.mkdir(exist_ok=True)
roles=['vanguard','lancer']
with test.sync_playwright() as pw:
 b=test.launch(pw)
 for n,f in enumerate(test.inputs):
  p=test.page(b,f)
  for role in roles:
   p.evaluate('setup',[role,'close'])
   p.evaluate('()=>{for(let i=0;i<65;i++)tick(i,.04)}')
   for i in range(65,150):
    d,data=p.evaluate('shot',i)
    prefix=folder/f'{role}-{n}-{i}'
    prefix.with_suffix('.png').write_bytes(test.base64.b64decode(data))
    prefix.with_suffix('.txt').write_text(str(d))
    if i%20==5:print(prefix,flush=True)
  p.close()
movie=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','800x384','-r','25','-i','-','-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','dist/AB.mp4'],stdin=subprocess.PIPE)
font=lambda size:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
for role,label in zip(roles,['Vanguard','Spearman']):
 for i in range(65,150):
  frame=Image.new('RGB',(800,384),'#111c25')
  draw=ImageDraw.Draw(frame)
  draw.text((16,8),label,fill='white',font=font(20))
  draw.text((784,10),'Move to occupied tile' if i<85 else 'Explicit Attack   +%.2f s'%((i-84)*.04),font=font(17),fill='#ffda91',anchor='ra')
  for n,title in enumerate(['A    Corrected C08','B    Engagement spacing']):
   prefix=folder/f'{role}-{n}-{i}'
   frame.paste(Image.open(prefix.with_suffix('.png')),(400*n,70))
   draw.text((16+400*n,42),title,font=font(16),fill=['#acceec','#94edd2'][n])
   draw.text((16+400*n,356),'Root to wisp    %.3f tiles'%float(prefix.with_suffix('.txt').read_text()),font=font(15),fill='white')
  draw.line((399,40,399,380),fill='#30414a')
  movie.stdin.write(frame.tobytes())
movie.stdin.close()
assert movie.wait()==0
