from pathlib import Path
import sys
sys.path.insert(0,'tools')
from build_miniature_captains import captains
three=Path('dist/three').resolve()
Path('dist/ref8.html').write_bytes(captains(three,articulate=False))
from build_miniature_shared_motion import shared_motion
assert captains(three,mixed=True)==shared_motion(three)
