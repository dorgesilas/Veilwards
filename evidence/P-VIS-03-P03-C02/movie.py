from lab import *
from PIL import Image,ImageDraw,ImageFont
import base64,io,subprocess
intro="""
window.picture=([span,x,z])=>{
 Object.assign(cameraRig,{x:(x??unit.x)-MAP_CENTER.x,z:(z??unit.z)-(H-1)/2,span,yaw:span>5?.15:1.15});
 render();
 const c=document.createElement('canvas');c.width=640;c.height=480;
 for(const layer of [canvas,fxLayer])c.getContext('2d').drawImage(layer,0,0,640,480);
 const point=k=>{let mat=new THREE.Matrix4();bowWood.getMatrixAt(k,mat);return new THREE.Vector3(0,.5,0).applyMatrix4(mat)};
 return [c.toDataURL().split(',')[1],point(1).distanceTo(point(3))];
}
"""
with sync_playwright() as pw:
 b=launch(pw)
 pages=[page(b,r,(here/'drill.js').read_text()+intro) for r in (True,False)]
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
 def pair(label,cam):
  im=Image.new('RGB',(1280,516),'#142431')
  for n,p in enumerate(pages):
   pic,length=p.evaluate('picture',cam)
   im.paste(Image.open(io.BytesIO(base64.b64decode(pic))),(n*640,36))
   if label=='Rest':print(length,flush=True)
   ImageDraw.Draw(im).text((n*640+16,7),f'C0{1+n}    /    '+label,font=font)
  return im
 for p in pages:
  p.set_viewport_size(dict(width=640,height=480))
  p.evaluate("init(['march','archer']);tick(.04)")
 still=Image.new('RGB',(1280,1032))
 for j,s in enumerate((16.6,2)):still.paste(pair('Rest',[s,None,None]),(0,516*j))
 still.save(here/'bow.png')
 for title,scenes in [('turns',[('march',[(0,172),(215,276),(340,406)])]),('stations',[('flank',[(0,141)]),('crowd',[(0,42)]),('close',[(0,36)]),('ridge',[(35,95)])])]:
  movie=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x516','-r','25/3','-i','-','-c:v','libx264','-threads','2','-crf','13','-pix_fmt','yuv420p',str(here/(title+'.mp4'))],stdin=subprocess.PIPE)
  for mode,ranges in scenes:
   print(mode,flush=True)
   for p in pages:p.evaluate("init",[mode,'archer'])
   for i in range(ranges[-1][1]):
    for p in pages:p.evaluate("i=>{advance(i,.04)}",i)
    if any(a<=i<z and (i-a)%3==0 for a,z in ranges):
     movie.stdin.write(pair(f'{"Friendly stress" if mode=="crowd" else mode.title()}    /    1×    {(i+1)*.04:.2f} s',[16.6,4,6]).tobytes())
  movie.stdin.close();assert not movie.wait()
