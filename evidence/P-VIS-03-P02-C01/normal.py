import re,zipfile
from pathlib import Path
def norm(b):
 return re.sub(rb'const BENCHMARK_BUILD=[^;\n]+;',b'',b)
for a in Path('base/dist').iterdir():
 b=Path('clean/dist')/a.name
 if a.suffix=='.zip':
  with zipfile.ZipFile(a) as x, zipfile.ZipFile(b) as y:
   assert x.namelist()==y.namelist()
   for name in x.namelist():assert norm(x.read(name))==norm(y.read(name))
 else:assert norm(a.read_bytes())==norm(b.read_bytes())
 print(a.name,'identical' if a.read_bytes()==b.read_bytes() else 'matches normalized')
