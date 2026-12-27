from observe import *
from PIL import Image,ImageDraw
import io
film="""
function still(steps,anchor,span){
 rng=51;
 const r=runSteps(steps).at(-1);
 Object.assign(cameraRig,{x:anchor[0]-9,z:anchor[1]-6.86,yaw:.15,span});
 render();
 const c=document.createElement('canvas');
 c.width=span===5?260:154;c.height=span===5?212:120;
 const ctx=c.getContext('2d');
 for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(c.width-layer.width)/2,(c.height-layer.height)/2);
 return [r.root,r.members.map((m,j)=>read(miniKits[chosenRole].body,j)),c.toDataURL().split(',')[1]];
}
"""
def shoot(n,keys):
 with browser():
  page,js=lab.open_page(source(n),(640,480),script=seed+base.script()+film)
  for key in keys:
   steps=cases[key]
   rows=json.load(gzip.open(Path('dist/sealed/40')/(key+{5:'A',6:'B',7:'C'}[n]+'.gz')))
   turn=not key.endswith('rest45')
   start=steps[1][1] if turn else max(i for i,r in enumerate(rows) if r['root'][5])+1
   indices=[0,2,4,6,8,10,12,14,16,18,20,22] if turn else [-5,0,3,6,10,15,20,35,46,53,60,len(rows)-1-start]
   for span in (16.6,5):
    w,h=(260,212) if span==5 else (154,120)
    sheet=Image.new('RGB',(6*(w+2),2*(h+23)+24),'#132134');d=ImageDraw.Draw(sheet)
    d.text((7,5),f'C0{n}    {key}    span {span}    seconds from '+('order' if turn else 'arrival'))
    for j,offset in enumerate(indices):
     part=steps[:-1]+[(steps[-1][0],start+offset-sum(x[1] for x in steps[:-1])+1)]
     r=rows[start+offset]
     root,body,pic=js('still(...'+json.dumps([part,rows[start]['root'],span])+')')
     assert root==r['root'] and body==[m['root'] for m in r['members']],(key,n,offset)
     x=j%6*(w+2);y=24+j//6*(h+23)
     sheet.paste(Image.open(io.BytesIO(base64.b64decode(pic))),(x,y))
     d.text((x+6,y+h+2),f'{offset*.04:+.2f}')
    sheet.save(dst/f'{key}-{span}-{n}.jpg',quality=95,subsampling=0)
    print(key,span,n,flush=True)
  page.close()
if __name__=="__main__":
 for n in sys.argv[1:]:shoot(int(n),['vanguard-rest45','lancer-rest45']+(['vanguard-reverse','lancer-mixed'] if n!='5' else []))
