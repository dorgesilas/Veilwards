"""Render only the recorded orders, verifying each WebGL submission against the trial."""
import io
import json
import base64
import subprocess
from PIL import Image, ImageDraw, ImageFont
from run_trial import HTML, TRIAL, OUT, browser, lab, seed, base, schedules
from check_trial import REPORT, load

# name, first tick, exclusive end, camera center, event tick, caption
SHOTS = [
    ('vanguard-after',79,259,4.35,7.6,104,'Diagonal stop and reissue'),
    ('lancer-mixed',25,100,10,6.8,45,'Withdrawal from contact'),
    ('lancer-mixed',136,241,10,2.45,168,'Return from combat'),
    ('vanguard-contact90',156,231,4,8,194,'Sudden contact  /  rejected handoff'),
]
CAPTURE = """
const crop=document.createElement('canvas');
crop.width=360;crop.height=240;
const ctx=crop.getContext('2d');
function snap(x,z) {
 miniatureStep(.04);
 Object.assign(cameraRig,{x:x-9,z:z-6.86,yaw:.15,span:16.6});
 render();
 for(const layer of [canvas,fxLayer])
  ctx.drawImage(layer,(crop.width-layer.width)/2,(crop.height-layer.height)/2);
 return [state.time,Array.from({length:5},(_,j)=>read(miniKits[chosenRole].body,j)),
         crop.toDataURL().split(',')[1]];
}
"""
def render(n):
    with browser():
        page,js = lab.open_page(HTML.decode(),(640,480),script=seed+base.script()+(TRIAL if n else '')+CAPTURE)
        for shot,(key,start,end,x,z,_,_) in enumerate(SHOTS):
            rows=load('40',key)[n]
            prefix=[]
            left=start
            for cmd,count in dict(schedules())[key]:
                prefix.append([cmd,min(count,left)])
                left-=prefix[-1][1]
                if left==0:break
            js('rng=51;runSteps('+json.dumps(prefix)+');true')
            for i in range(start,end):
                if rows[i]['cmd']:js(rows[i]['cmd'])
                t,poses,data=js(f'snap({x},{z})')
                assert t==rows[i]['t'] and poses==[m['root'] for m in rows[i]['members']],(key,i,n)
                (OUT/f'{shot}-{n}-{i}.png').write_bytes(base64.b64decode(data))
            print(n,shot,key,flush=True)
        page.close()

def film():
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
    bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
    with subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24',
             '-s','728x318','-r','25','-i','-','-vcodec','libx264','-pix_fmt','yuv420p',
             '-crf','14','-movflags','+faststart',str(REPORT/'arrival.mp4')],stdin=subprocess.PIPE) as proc:
        for shot,(_,start,end,_,_,zero,title) in enumerate(SHOTS):
            for i in range(start,end):
                frame=Image.new('RGB',(728,318),'#102231')
                draw=ImageDraw.Draw(frame)
                for n,name in enumerate(['A    C06','B    Retain spacing']):
                    x=n*368
                    frame.paste(Image.open(OUT/f'{shot}-{n}-{i}.png'),(x,36))
                    draw.text((x+14,9),name,font=bold,fill=['#C5DFFF','#91E6BD'][n])
                draw.text((14,288),title,font=bold,fill='#FFBC90' if shot==3 else '#FFFFFF')
                unit=['arrival','order','arrival','target'][shot]
                draw.text((714,288),f'1×     /     {(i-zero)*.04:+.2f} s from {unit}',font=font,anchor='ra')
                proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        assert proc.wait()==0

if __name__=='__main__':
    import sys
    if len(sys.argv)>1:render(int(sys.argv[1]))
    else:film()
