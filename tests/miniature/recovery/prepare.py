"""Prepare ignored historical replay inputs from the returned repository."""
import re, hashlib, shutil, base64, sys
from pathlib import Path
from subprocess import check_output

def git(*args):
 return check_output(['git',*args]).decode().strip()

def stamp(text,commit):
 return re.sub(r'(?<=BENCHMARK_BUILD=\{"commit":")[a-f0-9]{40}',commit,text)

dist=Path('dist')
three=dist/'three'
three.mkdir(exist_ok=True,parents=True)
for file in Path('artifacts').glob('*/*.html'):
 shutil.copy(file,dist)
source=next(dist.glob('*C03_Organic*')).read_text()
for name,data in zip(['core','module'],re.findall(r"threeScript\(atob\('([^']+)'\)",source)):
 (three/f'three.{name}.min.js').write_bytes(base64.b64decode(data))
shutil.copy(three/'three.module.min.js',three/'three.module.js')
(dist/'LICENSE').write_text(source[source.index('The MIT License'):].split('\n-->')[0])
shutil.copytree('tests/miniature/momentum',dist/'pinned/tests/miniature/momentum',dirs_exist_ok=True)
returned=dist/'returned'
returned.mkdir(exist_ok=True)
for n in [5,6,7]:
 shutil.copy(next(dist.glob(f'*P02-C0{n}_*html')),returned)
# The extra C02 loader checks a historical file that is never run.
# The unchanged infantry builder uses the current checkout's metadata.
sys.path.insert(0,'tools')
from build_infantry import build
from build_miniature_fluid import fluid, NAME
infantry=build(three).decode()
meta=re.search(r'const BENCHMARK_BUILD=(.*?);',infantry)[1]
assert '"dirty":false' in meta
ref=stamp(infantry,'599dfb95df4176e5a1529eaa05e3831b18d1af09').replace(git('rev-parse','HEAD:src'),'8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543')
assert hashlib.sha256(ref.encode()).hexdigest()=='b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403'
(dist/'P03-C02.html').write_text(ref)
# Recreate the Stage 1 + C04 / C05 trees in an isolated index.
import os,tempfile
with tempfile.TemporaryDirectory(dir=dist) as tmp:
 env=dict(os.environ,GIT_INDEX_FILE=str(Path(tmp).resolve()/'index'))
 def index(*args):return check_output(['git',*args],env=env).decode().strip()
 index('read-tree','4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae')
 for n,name,expected in [(4,'fluid','21c21b90d8db060f0f5d270887a15f96b8de151c'),
                         (5,'momentum','ea42c4dd1b33310e5a68d0218cfad1854fc10780')]:
  files=[f'src/experiments/miniature/{name}',f'tools/build_miniature_{name}.py']
  if n==4:files.append('tests/miniature/fluid')
  index('reset','-q','13c2133026cbd5525c1902affdc42523e37ad567','--',*files)
  tree=index('write-tree')
  print(n,tree,git('rev-parse',tree+':src'))
  assert git('rev-parse',tree+':src')==expected
  assert tree==('f0470e750f49c7e1c015096b3cf54677050de03d' if n==4 else 'dd3ddafd8ed248c1e7e5b59e558c00543b4b4604')
(dist/NAME).write_text(fluid(three).decode().replace(git('rev-parse','HEAD:src'),'21c21b90d8db060f0f5d270887a15f96b8de151c'))
# Historical trial.py and capture.py check exact original hashes. Normalize
# only the commit in these ignored fixtures. Keep returned playables intact.
for tag,pin,want in [
('C04','5525ad1a73d0375b47d0ee70cceb6608d78fabaa','45f3504225061234f4500344c806da5cdb6a71c54d0ce4b0bc4644fd501876eb'),
('C05','e88f03cbe05199eb09282ac14ea72283eb34e203','eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c'),
('C06','b54575f6c6822c97be064a220763ccceb95a2bd0','df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef')]:
 p=next(dist.glob('*'+tag+'*html'))
 b=stamp(p.read_text(),pin)
 h=hashlib.sha256(b.encode()).hexdigest()
 print(tag,h,want==h)
 assert h==want
 p.write_text(b)
