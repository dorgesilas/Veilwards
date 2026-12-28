from replay import *
extra="""
window.snapshot=()=>{
 const s=liveRole(chosenRole);
 Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:s.z-(H-1)/2+.6,span:CAMERA_DEFAULT_SPAN,yaw:.15});
 render();
 const crop=document.createElement('canvas');crop.width=400;crop.height=256;
 for(const layer of [canvas,fxLayer])crop.getContext('2d').drawImage(layer,(400-layer.width)/2,(256-layer.height)/2);
 return crop.toDataURL().split(',')[1];
};
"""
scenes=[('left','vanguard',87,245),('row','vanguard',109,145),('switch','vanguard',71,109),
        ('left','lancer',87,245),('left','lancer',317,481)]
def capture(tag):
    out=Path('dist')/tag/'shots'
    out.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b=launch(pw)
        for mode,role,start,end in scenes:
            p=viewer(b,tag,mode=='left',extra)
            p.evaluate('setup',[role,mode])
            for i in range(end):
                p.evaluate('i=>{stepTrial(i,.04)}',i)
                if i>=start and i%2:
                    shot=p.evaluate('snapshot()')
                    (out/f'{mode}-{role}-{i}.png').write_bytes(base64.b64decode(shot))
            p.close()
            print(tag,mode,role,start,flush=True)
if __name__=='__main__':capture(sys.argv[1])
