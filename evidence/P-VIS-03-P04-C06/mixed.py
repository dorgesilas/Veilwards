"""Build mixed8 (C05) and mixed9 (C06) ordinary regiment harnesses from dist/mixed7.html."""
from pathlib import Path
from build_refinement import refine
from build_dueling import dueling

base = Path('dist/mixed7.html').read_text()
Path('dist/mixed8.html').write_text(refine(base))
Path('dist/mixed9.html').write_text(dueling(base))
