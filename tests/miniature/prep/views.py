"""Fixed-camera native-scale strips. One column per 80 ms."""
from capture import *
from PIL import Image, ImageDraw
import io
script=seed+base.script()+"""
function film(steps,start,detail){
 rng=51;

 const pics=[];
 const clip=document.createElement('canvas');
 clip.width=detail?222:136;clip.height=detail?204:118;
 const ctx=clip.getContext('2d');
 let anchor;
 for(let index=start;index<=start+22;index+=2){
   rng=51;
   const part=steps.map(a=>a.slice());
   part[2][1]=index-start;
   const r=runSteps(part).at(-1);
   anchor??=r.root;
   Object.assign(cameraRig,{x:anchor[0]-9,z:anchor[1]-6.86,yaw:.15,span:detail?5:16.6});
   render();
   for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(clip.width-layer.width)/2,(clip.height-layer.height)/2);
   pics.push([r.root,r.members.map((m,j)=>read(miniKits[chosenRole].body,j)),clip.toDataURL().split(',')[1]]);
 }
 return pics;
}
"""
with browser():
    pages=[lab.open_page(src,(640,480),script=script) for src in [A,B]]
    for key in ['vanguard-reverse','lancer-reverse','lancer-mixed']:
        for detail in ([False,True] if key.endswith('reverse') else [True]):
            w,h=(222,204) if detail else (136,118)
            sheet=Image.new('RGB',((w+3)*6,4*h+88),'#122238')
            d=ImageDraw.Draw(sheet)
            start=cases[key][1][1]
            tag=key+('-detail' if detail else '-RTS')
            d.text((6,4),tag+'     C05 above     C06 below     Time from order')
            for k,(_,js) in enumerate(pages):
                rows=json.load(gzip.open(Path('dist/sealed/40')/(key+'AB'[k]+'.gz')))
                for j,(root,body,pic) in enumerate(js('film(...'+json.dumps([cases[key],start,detail])+')')):
                    frame=rows[start+j*2]
                    assert root==frame['root'] and body==[m['root'] for m in frame['members']],(key,j,k)
                    x=j%6*(w+3);y=24+(j//6)*(2*h+32)
                    sheet.paste(Image.open(io.BytesIO(base64.b64decode(pic))),(x,y+k*(h+2)))
                    d.text((x+5,y+2*h+5),f'{j*.08:.2f} s')
            sheet.save(out/(tag+'.jpg'),quality=96,subsampling=0)
            print(tag,'matches',flush=True)
    for p,_ in pages:p.close()
