from pathlib import Path
from PIL import Image,ImageChops
from hashlib import sha256
import json
def diff(a,b,box=None):
 a,b=[Image.open(f).convert('RGB') for f in (a,b)]
 if box:a,b=a.crop(box),b.crop(box)
 return ImageChops.difference(a,b).getbbox()
out={}
for f in sorted(Path('new').glob('*-before.png')):
 name=f.name[:-11]
 aft=f.with_name(name+'-after.png')
 assert not diff(f,Path('old')/f.name),name
 assert diff(f,aft),name
 check={'historicalC01':True,'changedBounds':diff(f,aft)}
 if name.startswith(('scale-','side','front','oblique')):
  check['rightHalfIdentical']=not diff(f,aft,(600,0,1200,720))
 if name=='line':check['captainCropIdentical']=not diff(f,aft,(508,204,668,470))
 out[name]=check
print(json.dumps(out,indent=2))
