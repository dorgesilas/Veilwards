from pathlib import Path
import json,hashlib,subprocess
print('P04 published artifact versus C01 set to P04')
control=json.load(open('history/history.json'))
assert control['sha256']=='12bc78e8bec9f25b4b5a447ccec46df09994432762cd0c7008d7a0f0ac484e01'
for k in control['samples']:
 f=Path('history')/(k+'.png')
 g=Path('gallery')/f.name
 if not g.exists():g=Path('mixed')/f.name.replace('override','helmet')
 a=f.read_bytes();d='identical'
 if a!=g.read_bytes():
  p=subprocess.run(['compare','-metric','ae',str(f),str(g),'null:'],capture_output=True,text=True)
  assert p.returncode in (0,1)
  d=p.stderr+' pixels differ'
 print(k,hashlib.sha256(a).hexdigest(),d)
