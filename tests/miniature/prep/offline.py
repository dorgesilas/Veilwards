"""Use the C04 control itinerary on the uninstrumented C06 standalone bytes."""
from capture import *
file=Path('tests/miniature/fluid/offline.py')
src=file.read_text().replace('from replay import *','from capture import *\nnew=B')
src=src.replace('P-VIS-03-P02-C04','P-VIS-03-P02-C06')
src=src.replace("p.goto(file.as_uri(),timeout=90000)","p.set_content(file.read_text(),timeout=90000)")
src=src.replace('PASS file controls','PASS offline embedded controls')
exec(compile(src,str(file),'exec'),{})
