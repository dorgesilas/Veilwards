from pathlib import Path
import hashlib,subprocess
files=sorted(Path('history').glob('before*.png'))
print(len(files),'matched camera setups')
assert len(files)==25
for f in files:
 g=Path('finalgallery')/f.name
 a=f.read_bytes()
 result='identical'
 if a!=g.read_bytes():
  d=subprocess.run(['compare','-metric','ae',str(f),str(g),'null:'],capture_output=True,text=True)
  result=d.stderr+' pixels differ'
 print(f.name,hashlib.sha256(a).hexdigest(),result)
