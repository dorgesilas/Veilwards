from pathlib import Path
from build_captain_facing import facing
from build_footwork import footwork
from build_refinement import refine
p=Path('dist')
v=footwork(facing((p/'mixed10.html').read_text(),True))
if (p/'mixed7.html').exists():assert v==(p/'mixed7.html').read_text()
(p/'mixed7.html').write_text(v)
(p/'mixed8.html').write_text(refine(v))
