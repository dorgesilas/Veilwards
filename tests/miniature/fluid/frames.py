"""Paired camera-following Training crops at actual simulator timestamps."""
import base64
from replay import *
from PIL import Image, ImageDraw, ImageFont
from io import BytesIO
from time import monotonic

# Every intervening tick executes, even where the sheet uses a sparse sample.
series={'jog':[51,58,65,71,78,84,91,98,105,112,119,126,133,144,160],
        'march45':[27,28,30,32,34,36,37,38,39,40,41,42,44,47,55],
        'combat':[70,75,82,92,109,121,133,149,159,174,191,218,245,275,305],
        'rest45':[95,110,120,125,130,135,140,145,150,155,160,165,168,170,173]}
font=ImageFont.truetype('DejaVuSans.ttf',14)
script=base.script()+"""
function shot(key,steps,w,h,span){
 const r=runSteps(steps).at(-1);
 Object.assign(cameraRig,{x:r.root[0]-9,z:r.root[1]-6.86,yaw:.15,span});render();
 const clip=document.createElement('canvas');clip.width=w;clip.height=h;
 const ctx=clip.getContext('2d');
 for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(w-layer.width)/2,(h-layer.height)/2);
 return [r.root,r.members.map((m,j)=>read(miniKits[chosenRole].body,j)),clip.toDataURL().split(',')[1]];
}
"""
def collect(key,detail,pages):
    a=monotonic()
    w,h,span=(272,196,4.3) if detail else (160,126,16.6)
    ticks=series[key.split('-')[1]]
    sheet=Image.new('RGB',(5*(w+4),3*(2*h+34)+36),'#121f31')
    draw=ImageDraw.Draw(sheet)
    label='detail' if detail else 'RTS'
    draw.text((6,8),f'{key}   /   {label}      C03 above   +   C04 below      Tick   /   simulation seconds',font=font)
    for build,(page,js) in enumerate(pages):
        rows=json.load(gzip.open(out/'40'/(key+('' if build else '-old')+'.json.gz')))
        for j,i in enumerate(ticks):
            commands=[(k,r['cmd']) for k,r in enumerate(rows[:i+1]) if r['cmd']]
            steps=[[cmd,end-k] for (k,cmd),end in zip(commands,[u for u,c in commands[1:]]+[i+1])]
            root,body,pic=js('shot(...'+json.dumps([key,steps,w,h,span])+')')
            assert root==rows[i]['root'] and body==[m['root'] for m in rows[i]['members']],(key,i)
            x=2+(j%5)*(w+4);y=36+(j//5)*(2*h+34)
            sheet.paste(Image.open(BytesIO(base64.b64decode(pic))),(x,y+build*(h+2)))
            draw.text((x+5,y+2*h+5),f"{i}   /   {rows[i]['t']:.2f} s",font=font)
    sheet.save(out/f'{key}-{label}.jpg',quality=94,subsampling=0)
    print(key,label,round(monotonic()-a,1),'s',flush=True)

with browser():
    pages=[lab.open_page(src,(640,480),script=script) for src in (old,new)]
    for k in sys.argv[1:] or ['vanguard-jog','lancer-march45','lancer-jog','vanguard-march45','lancer-combat','vanguard-rest45']:
        for detail in ([True,False] if k in ['vanguard-jog','lancer-march45'] else [True]):
            collect(k,detail,pages)
    for page,js in pages:page.close()
