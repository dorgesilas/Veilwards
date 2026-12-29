"""Title the two synchronized CPU views at real simulation speed."""
import json,subprocess
from pathlib import Path
frames=json.loads(Path('dist/film8.json').read_text())
assert len(frames)==700
names=dict(vanguard='01    BRAN',lancer='02    KAEL',archer='03    WREN',healer='04    MIRA')
sub="""[Script Info]
ScriptType: v4.00+
PlayResX: 1600
PlayResY: 748
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,DejaVu Sans,36,&H00EAF4FF,&H00000000,&H00172732,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def timestamp(i):
    return f'0:00:{i//25:02}.{i%25*4:02}'
def show(i,j,x,y,text,color='EAF4FF',size=28):
    global sub
    sub+=f'Dialogue: 0,{timestamp(i)},{timestamp(j)},Title,,0,0,0,,{{\\pos({x},{y})\\fs{size}\\c&H{color}&}}{text}\n'
for j,(role,i,t,label,*_) in enumerate(frames):
    if i==0:
        show(j,j+175,36,39,names[role],'83CBF9',35)
    show(j,j+1,330,39,label)
    show(j,j+1,1400,39,f'{t:05.2f} s')
    if i in (0,40,138):
        show(j,j+{0:40,40:98,138:37}[i],838,713,'FRONT   /   CLOSE' if i==40 else 'TACTICAL   /   RTS','C6D9BF',23)
show(0,700,36,713,'SIDE   /   CLOSE','C6D9BF',23)
show(0,700,848,39,'C08    /    CPU RECONSTRUCTION    /    1×','C6D9BF',24)
Path('dist/titles8.ass').write_text(sub)
raw='-f rawvideo -pix_fmt rgb24 -s 800x600 -r 25 -i'.split()
subprocess.run(['ffmpeg','-loglevel','error','-y',*raw,'dist/side8.raw',*raw,'dist/front8.raw',
 '-filter_complex','hstack,pad=1600:748:0:78:color=0x10202b,drawbox=x=798:y=78:w=4:h=600:c=0x10202b:t=fill,ass=dist/titles8.ass',
 '-c:v','libx264','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
 'evidence/P-VIS-03-P03-C08/captains.mp4'],check=True)
