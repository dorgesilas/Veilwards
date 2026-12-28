from lab import *
from PIL import Image,ImageDraw,ImageFont
import base64,io,subprocess
intro="""
window.shot=(i)=>{
 if(i===0){boot();attackDummy(state.enemies[0]);}
 if(i===99)marchTo(3);
 if(i===128){boot();attackDummy(state.enemies[1]);}
 if(i===298){boot();state.enemies[0].x=4.4;state.enemies[0].z=5.6;attackDummy(state.enemies[0]);}
 tick(.04);
};
window.picture=span=>{
 Object.assign(cameraRig,{x:unit.x-MAP_CENTER.x,z:unit.z-(H-1)/2+(span>5?1:0),span,yaw:span>5?.15:1.15});
 render();
 const c=document.createElement('canvas');c.width=800;c.height=600;
 for(const layer of [canvas,fxLayer])c.getContext('2d').drawImage(layer,0,0);
 return c.toDataURL().split(',')[1];
}
"""
with sync_playwright() as pw:
 p=page(launch(pw),extra=intro)
 movie=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','800x600','-r','25/2','-i','-','-c:v','libx264','-threads','2','-crf','14','-pix_fmt','yuv420p','dist/archer.mp4'],stdin=subprocess.PIPE)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
 def shot(span):return Image.open(io.BytesIO(base64.b64decode(p.evaluate('picture',span)))).convert('RGB')
 for i in range(376):
  p.evaluate('shot',i)
  if i==96:shot(2).save('dist/bow.png')
  if i%2:
   im=shot(16.6)
   d=ImageDraw.Draw(im);d.rectangle((0,0,800,41),fill='#142431')
   d.text((18,9),'ARCHER    /    '+('Approach and draw' if i<99 else 'Move during draw' if i<128 else 'Two threats' if i<298 else 'Close range'),font=font)
   d.text((780,9),f'1×     {(i+1)*.04:.2f} s',font=font,anchor='ra')
   movie.stdin.write(im.tobytes())
 movie.stdin.close();assert not movie.wait()
