#!/usr/bin/env python3
"""Package an unnumbered development candidate and its immutable rollback."""
from pathlib import Path
import zipfile
root=Path(__file__).resolve().parent.parent;dest=root/'dist/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(root.rglob('*')):
  if not p.is_file() or p==dest or any(x in p.parts for x in ['__pycache__','.git','node_modules']):continue
  info=zipfile.ZipInfo('Veilwards_Combat_Foundations_Batch1_Candidate/'+p.relative_to(root).as_posix(),(2026,11,12,0,0,0));info.external_attr=0o644<<16
  z.writestr(info,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
print(dest)
