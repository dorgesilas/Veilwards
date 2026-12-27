"""From the review checkout, rebuild both HTML files at their own clean commits."""
from pathlib import Path
from subprocess import check_output as run
import difflib,hashlib,tempfile
def git(*args):return run(['git',*args]).decode().strip()
a='5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a'
b='5bb8714f0961e9c9a2714e294af32cec565739de'
assert git('rev-parse',b+'^')==a
assert git('diff','--name-only',a,b).splitlines()==['src/experiments/miniature/recovery/settle.part','tools/build_miniature_recovery.py']
assert git('rev-parse','13c2133:tests')=='1cbdb8e5c4224c811b99c2ee8e16864bf70c4d6e'
assert git('rev-parse',a+':src')=='32d0e48e3ee3af4aec69f187ac02b1f20beed071'
assert git('rev-parse',a+':tools')=='68f202316829cb99d94b599c4099d114b3e4eded'
pairs=[]
for n,commit,name in [(6,a,'preparation'),(7,b,'recovery')]:
 with tempfile.TemporaryDirectory(dir='dist') as tmp:
  root=Path(tmp)/'clean'
  git('worktree','add','-q','--detach',str(root),commit)
  try:
   for suffix in ['','^','^{tree}',':src',':tools',':tests',':src/engine',':src/experiments/miniature/preparation',':src/experiments/miniature/momentum']:
    print(commit+suffix,git('rev-parse',commit+suffix))
   assert not git('-C',str(root),'status','--short')
   print(run(['python3','-B','tools/build_miniature_'+name+'.py',str(Path('dist/three').resolve())],cwd=root).decode())
   html=next((root/'dist').glob('*Solo.html'))
   data=html.read_bytes()
   assert data==(Path('artifacts')/f'P-VIS-03-P02-C0{n}'/html.name).read_bytes()
   assert data==(Path('dist/returned')/html.name).read_bytes()
   assert b'"dirty":false' in data
   pairs.append(data.decode().splitlines(keepends=True))
   print('clean = artifact = replay')
  finally:git('worktree','remove',str(root))
diff=list(difflib.unified_diff(*pairs,fromfile='C06',tofile='C07',n=0))
assert sum(line.startswith('@@') for line in diff)==5
print(''.join(diff))
