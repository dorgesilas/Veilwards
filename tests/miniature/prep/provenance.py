"""From the C06 evidence checkout. Requires A and B implementation commits."""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import check_output
import difflib, hashlib, json
def git(*args):return check_output(['git',*args]).decode().strip()
a='e88f03cbe05199eb09282ac14ea72283eb34e203'
b='b54575f6c6822c97be064a220763ccceb95a2bd0'
assert git('rev-parse',b+'^')==a
assert git('diff','--name-only',a,b).splitlines()==['src/experiments/miniature/preparation/pivot.part','tools/build_miniature_preparation.py']
pairs=[]
for commit,kind,artifact,sha in [
 (a,'momentum','113ac81bc08732d2c976f3a430304a48ff0ea20a','eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c'),
 (b,'preparation','eb07126dc348e9900caf9721bc22fa5a6e6f571f','df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef')]:
    with TemporaryDirectory() as tmp:
        root=Path(tmp)/'source'
        git('worktree','add','--quiet','--detach',str(root),commit)
        try:
            print(kind,commit)
            for p in ['^{tree}',':src',':src/engine',':src/experiments/miniature/momentum',':tests']:
                print(p,git('rev-parse',commit+p))
            assert not git('-C',str(root),'status','--short')
            print(check_output(['python3','-B','tools/build_miniature_'+kind+'.py','handoff-context/three/build'],cwd=root).decode())
            src=next((root/'dist').glob('*Solo.html'))
            data=src.read_bytes()
            dest='artifacts/P-VIS-03-P02-C0'+('5' if commit==a else '6')+'/'+src.name
            assert data==check_output(['git','show',artifact+':'+dest])==(Path('dist')/src.name).read_bytes()
            assert hashlib.sha256(data).hexdigest()==sha
            pairs.append(data.decode().splitlines(keepends=True))
            print('clean = artifact = replay input',artifact)
        finally:git('worktree','remove',str(root))
diff=list(difflib.unified_diff(*pairs,fromfile='C05',tofile='C06',n=0))
assert sum(line.startswith('@@') for line in diff)==5
print(''.join(diff))
