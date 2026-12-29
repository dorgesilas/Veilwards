"""Run the original A10 approach diagnostic on the mixed C07 field."""
from pathlib import Path
import sys,types
old=Path('evidence/P-VIS-03-P02-C09-A09/check.py')
check=sys.modules['check']=types.ModuleType('check')
check.__file__=str(old)
src=old.read_text()
exec(src[:src.index('M01=next')]+src[src.index('def launch('):],vars(check))
a10=old.parent.with_name('P-VIS-03-P02-C09-A10')
sys.path.insert(0,str(a10))
exec((a10/'timing.py').read_text().replace("['A09','A10']","['P03-C07']"))
