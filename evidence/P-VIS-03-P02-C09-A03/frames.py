import test,base64,io
from test import Path,sync_playwright
from PIL import Image,ImageDraw,ImageFont
test.hook+="""
const crop=document.createElement('canvas');
crop.width=320;crop.height=180;
const ctx=crop.getContext('2d');
function snap(){
 miniatureStep(.04);
 Object.assign(cameraRig,{x:lanes[chosenRole]-9,z:.25,yaw:.15,span:16.6});
 render();
 for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(320-layer.width)/2,(180-layer.height)/2);
 return crop.toDataURL().split(',')[1];
}
"""
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 img=Image.new('RGB',(640,590),'#14232f')
 draw=ImageDraw.Draw(img)
 for k,pattern in enumerate(['*Continuous*','*A03*html']):
  p,js=test.load(br,next(Path('dist').glob(pattern)))
  p.set_viewport_size(dict(width=640,height=480))
  draw.text((k*320+12,12),['Corrected C08','A03 • Contact front'][k],font=font)
  for j,(role,n) in enumerate([('vanguard',5),('vanguard',1),('lancer',5)]):
   js(f'setup("{role}",{n});for(let j=0;j<84;j++)tick(.04,false);true')
   view=Image.open(io.BytesIO(base64.b64decode(js('snap()'))))
   img.paste(view,(320*k,48+180*j))
 img.save('../fronts.png')
