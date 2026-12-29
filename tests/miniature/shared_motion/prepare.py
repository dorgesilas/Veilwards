from pathlib import Path
import sys
sys.path.insert(0,'tools')
from build_miniature_shared_motion import shared_motion, engagement
for n,fn in [(6,engagement),(7,shared_motion)]:
    Path(f'dist/focused{n}.html').write_bytes(fn(Path('dist/three').resolve(),shared=False))
