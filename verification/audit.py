import json
from pathlib import Path
def data(path):
 return json.loads(Path('log/'+path).read_text())
result=json.loads(Path('log/special.log').read_text().splitlines()[2])
def colors(mode,name):
 return next(v for k,v in result[mode]['colors'] if k.endswith('/'+name))
for name in ['mira','acolyte']:
 base=colors('base',name)
 assert base[10:12]==['79508e','f2e8d2']
 assert colors('flash',name)[1]==('ffffff' if name=='mira' else 'f2ebd6') and colors('tint',name)[10:12]!=base[10:12]
 assert colors('reset',name)==base
for mode in ['base','flash','tint','reset']:
 assert colors(mode,'mira')[4:12]==colors(mode,'acolyte')[4:12]
for scene in ['line','march','battle','heal','recovery','reg']:
 key='-combat.json' if scene in ['battle','heal','recovery'] else '-stats.json'
 a,b=[data(t+key)[scene] for t in ['base','c01']]
 for k in ['calls','materials','infantryBatches','imported']:assert a[k]==b[k]
 print(scene,*[(k,a[k],b[k]) for k in ['calls','triangles','geometryBytes','materials','infantryBatches']])
assert Path('log/paint.log').read_text().count(': true')==26
