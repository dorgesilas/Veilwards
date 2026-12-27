"""Use inherited camera crops and offline controls, preserving matrix checks."""
from trial import *

def adapt(file,changes):
    src=Path('tests/miniature/fluid',file).read_text()
    for a,b in [('from replay import *','from trial import *'),*changes]:
        assert src.count(a)==1,a
        src=src.replace(a,b)
    exec(compile(src,file,'exec'),{})

if sys.argv[1:] and sys.argv[1]=='offline':
    sys.argv.pop(1)
    adapt('offline.py',[('p.goto(file.as_uri(),timeout=90000)','p.set_content(file.read_text(),timeout=90000)'),
        ('P-VIS-03-P02-C04','P-VIS-03-P02-C05'),('PASS file controls','PASS offline embedded controls')])
else:
    adapt('frames.py',[("out/'40'","raw/'40'"),('C03 above   +   C04 below','C04 above   +   C05 below'),
        ('font=ImageFont',"""series.update(rest90=[0,5,12,20,25,30,42,52,60,70,75,85,93,103,115],march90=[26,27,28,29,30,31,32,33,35,37,39,42,45,50,60],
                      reverse=[37,38,39,40,42,44,46,48,50,52,54,56,58,60,64])
font=ImageFont"""),
        ('x:r.root[0]-9,z:r.root[1]-6.86','x:(span<5&&key.endsWith("combat")||span<5&&key.endsWith("rest90")?r.root[0]:lanes[chosenRole]-.65)-9,z:(span<5&&key.endsWith("combat")||span<5&&key.endsWith("rest90")?r.root[1]:6)-6.86'),
        ("['vanguard-jog','lancer-march45','lancer-jog','vanguard-march45','lancer-combat','vanguard-rest45']","['vanguard-march45','lancer-march90','vanguard-reverse','lancer-combat','lancer-rest90']"),
        ("[True,False] if k in ['vanguard-jog','lancer-march45'] else [True]","[True,False]")])
