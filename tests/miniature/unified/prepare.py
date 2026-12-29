from pathlib import Path
import sys
sys.path.insert(0,'tools')
from build_miniature_unified import unified
for name,shared in [('focused5',False),('reference4',True)]:
    Path('dist/'+name+'.html').write_bytes(unified(Path('dist/three').resolve(), shared=shared,viewer=not shared))
