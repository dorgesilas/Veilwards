"""Execute the original C01 assertions, redirecting only the files under test."""
from lab import *
old=here.with_name('P-VIS-03-P03-C01')
for name in sys.argv[1:]:
 src=(old/(name+'.py')).read_text().replace('P03-C01_Archer','P03-C02_Archer')
 if name=='tests':Path('dist/archer.jsonl').write_text('')
 if name=='melee':
  src=src.replace("('A10','P03-C02_Archer')","('A10','P03-C01_Archer','P03-C02_Archer')").replace('a,c=[','a,d,c=[').replace('assert a==c','assert a==d==c')
 print(name,flush=True)
 exec(compile(src,name+'.py','exec'),dict(__name__='__main__',here=old))
