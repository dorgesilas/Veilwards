#!/usr/bin/env python3
"""Package current source, documentation, releases and untouched immediate rollback."""
from pathlib import Path
import zipfile
root=Path(__file__).resolve().parent.parent
dest=root/'dist/Veilwards_v4451_Complete_Recovery_Kit.zip'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(root.rglob('*')):
  if not p.is_file() or p==dest or any(x in p.parts for x in ['__pycache__','.git','node_modules']):continue
  info=zipfile.ZipInfo('Veilwards_Recovery_Kit_v4451/'+p.relative_to(root).as_posix(),(2026,11,11,0,0,0))
  info.external_attr=0o644<<16
  z.writestr(info,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
print(dest)
