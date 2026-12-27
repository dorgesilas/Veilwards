from observe import *
new=source(7)
out=dst
file=Path('tests/miniature/fluid/offline.py')
exec(compile(file.read_text().replace('from replay import *','').replace('p.goto(file.as_uri(),timeout=90000)','p.set_content(file.read_text(),timeout=90000)').replace('PASS file controls','PASS embedded offline controls').replace('P-VIS-03-P02-C04','P-VIS-03-P02-C07'),str(file),'exec'))
