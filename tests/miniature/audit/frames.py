"""Native browser canvas sequences, all intervening movement ticks replayed."""
from common import *
import base64,tempfile,subprocess
series={
 'jog':[1,25,39,47,54,55,58,61,*range(64,125,3),135,145,150,159,170,181,201,212,230,248,267,303,340,392],
 'march45':[1,20,*range(27,44),47,52,62,91,150],
 'reverse':[1,25,36,*range(38,55),56,62,110,180],
 'combat':[1,34,55,65,*range(73,133,3),136,146,154,166,190,210,231,300],
 'edge':[1,30,54,65,*range(69,159,5),174,189,210,230,253,265,272,277,283,290,296,301,306,311,320,330,359,375,425,500],
 'pocket':[1,37,56,69,*range(72,176,4),196,222,246,271,297,320,346,369,390,409,446,550]
}
def capture(page,js,key,view,folder):
    close=view=='detail'
    w,h,span=(320,244,4.3) if close else (190,150,16.6)
    role,name=key.split('-')
    seq=json.load(gzip.open(out/(key+'.json.gz')))
    labels=[]
    for i in series[name]:
        rows=seq[:i+1];r=rows[-1]
        cmds=[(j,f['cmd']) for j,f in enumerate(rows) if f['cmd']]
        steps=[[cmd,nextj-j] for (j,cmd),nextj in zip(cmds,[t for t,_ in cmds[1:]]+[i+1])]
        tick,cmd=cmds[-1]
        tag='reset'
        if tick:
            a=cmd.split(';')[-1]
            if 'miniatureOrder' in a:tag=a.split('x:')[1].split('}')[0].replace('z:','')
            else:tag=str(7 if role=='vanguard' else 10)+','+a.split('(')[1].split(')')[0]
        camera=dict(x=r['root'][0]-9,z=r['root'][1]-6.86,yaw=.15,span=span)
        got=js(f"""(()=>{{
         const r=runSteps({json.dumps(steps)}).at(-1);
         Object.assign(cameraRig,{json.dumps(camera)});render();
         const clip=document.createElement('canvas');clip.width={w};clip.height={h};
         const ctx=clip.getContext('2d');
         for(const layer of [canvas,fxLayer])ctx.drawImage(layer,({w}-layer.width)/2,({h}-layer.height)/2);
         const k=miniKits[chosenRole];
         return [r.root,r.members.map((m,j)=>read(k.body,j)),clip.toDataURL().split(',')[1]];
        }})()""")
        assert got[0]==r['root'] and got[1]==[m['root'] for m in r['members']],(key,i)
        path=folder/f'{i}.png'
        path.write_bytes(base64.b64decode(got[2]))
        labels+=['-label',f'{i} / {r["t"]:.2f}s   {tick}>{tag}',str(path)]
    subprocess.run(['montage','-background','#162231','-fill','white','-font','DejaVu-Sans','-pointsize','13',
         '-title',f'C03   {key}   /   {view}   /   tick + sim seconds     command tick > x,z',*labels,
         '-tile','6x','-geometry','+2+3',str(out/f'{key}-{view}.jpg')],check=True)
    print(key,view,len(labels)//3,flush=True)
with browser(),tempfile.TemporaryDirectory() as tmp:
    page,js=lab.open_page(html,(720,540),script=base.script())
    for name in sys.argv[1:] or series:
        for role in ['vanguard','lancer']:
            for view in ['RTS','detail']:
                capture(page,js,role+'-'+name,view,Path(tmp))
    page.close()
