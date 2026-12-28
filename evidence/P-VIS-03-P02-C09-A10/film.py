"""Compose synchronized native RTS crops at 12.5 fps. Labels use recorded telemetry."""
from capture import scenes
from replay import *
from PIL import Image,ImageDraw,ImageFont
import subprocess
def font(n,bold=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',n)
title,label,small=font(28,True),font(22,True),font(18)
proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1248x576','-r','25/2','-i','-','-c:v','libx264','-threads','2','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart','dist/guards.mp4'],stdin=subprocess.PIPE)
for mode,role,start,end in scenes:
    key=f'40-{mode}-{role}.gz'
    pair=[json.load(gzip.open(Path('dist')/tag/key))[1] for tag in ['A09','A10']] if mode=='left' else [v[1] for v in json.load(gzip.open(Path('dist/A10')/key))[:2]]
    for i in range(start,end,2):
        name={'lancer':'Spearman','vanguard':'Vanguard'}[role]
        event=('Crowded row turn' if mode=='row' else 'Crowded target switch' if mode=='switch' else
               'Approach the pair' if i<143 else 'Attack left' if i<178 else 'Switch right' if i<266 else
               'Approach the trio' if i<376 else 'Attack front' if i<416 else 'Switch to rear left')
        frame=Image.new('RGB',(1248,576),'#0d1723')
        draw=ImageDraw.Draw(frame)
        draw.text((20,12),name+'   /   '+event,font=title,fill='white')
        draw.text((1224,20),f'1×     ·     {(i+1)*.04:.2f} s     ·     40 ms',font=small,fill='#ccdaea',anchor='ra')
        for j,tag in enumerate(['A09','A10']):
            x=16+616*j
            pic=Image.open(Path('dist')/tag/'shots'/f'{mode}-{role}-{i}.png')
            frame.paste(pic.resize((600,384),Image.Resampling.LANCZOS),(x,91))
            col=['#b6d4fa','#78e3c0'][j]
            draw.text((x+4,55),['A09    Baseline','A10    Diagnostic'][j],font=label,fill=col)
            m=pair[j][i]['members']
            assert pair[0][i]['root']==pair[1][i]['root']
            for k,a in enumerate(m):
                text='strike' if a['started'] else 'queued' if a.get('at') is not None else 'watch' if a.get('lock') else 'free'
                target=a.get('enemy') if a.get('at') is not None else a.get('lock')
                if target:text+=' '+str(target)
                c=['#d8e7f3','#ffc581'][int(a['started'])]
                draw.text((x+120*k+5,491),str(a['id'])+'  '+text,font=small,fill=c)
        draw.line((18,528,1228,528),fill='#345369')
        draw.text((20,540),'Member ID   /   state and dummy ID       •       Strike includes wind-up and recovery',font=small,fill='#acbfd0')
        draw.text((1228,540),'Training Solo     /     RTS 16.6',font=small,fill='#acbfd0',anchor='ra')
        proc.stdin.write(frame.tobytes())
proc.stdin.close()
assert proc.wait()==0
