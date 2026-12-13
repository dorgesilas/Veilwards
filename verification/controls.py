from pathlib import Path
import subprocess, json
from PIL import Image,ImageChops
s=Path('repro.cjs').read_text()
s=s.replace("const file=path.join(__dirname,'../rest-delivery/Veilwards_P-VIS-02-P02-C02_Solo.html');","const file=process.argv[4];")
s=s.replace("function probe(){","function probe(){\n performance.now=()=>10000;")
s=s.replace("   await call('load','lineup');\n   await call('camera',5.65", """   await call('load','lineup');
   if(process.argv[5])await page.selectOption('select[aria-label="Vanguard sword carry"] >> nth=0',process.argv[5],{timeout:4000});
   await call('camera',5.65""".replace('select[aria-label',''.join(['#infantryTrain ','select[aria-label'])))
s=s.replace('    await save(\'live\'+i,true,steps);',"""    await save('live'+i,true,steps);""")
s=s.replace('  testMarker:', '  // Matched origins and simulation ticks')
Path('history.cjs').write_text(s)
for ver,older,option in [('01','kit','prior'),('02','rest','front')]:
 for label,folder,name,carry in [('original',older,ver,''),('retained','steady','03',option)]:
  out=label+ver
  subprocess.run(['node','history.cjs','repro',out,f'../{folder}-delivery/Veilwards_P-VIS-02-P02-C{name}_Solo.html',carry],check=True)
 for i in range(7):
  def im(label):return Image.open(f'{label}{ver}/live{i}.png').convert('RGB')
  assert not ImageChops.difference(im('original'),im('retained')).getbbox(),(ver,i)
 print('C'+ver,'matched all 7',flush=True)
