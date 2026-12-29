from pathlib import Path
import sys
sys.path.insert(0,'tools')
from build_miniature_eligibility import engagement, unified
for name,fn in [('focused5',unified),('focused6',engagement)]:
    Path('dist/'+name+'.html').write_bytes(fn(Path('dist/three').resolve(),shared=False))
