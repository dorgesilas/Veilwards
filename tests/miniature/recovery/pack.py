"""One lossless zstd stream per role and clock, alternating builds per case."""
from pathlib import Path
import gzip,sys,subprocess,hashlib
out=Path('evidence/P-VIS-03-P02-C07')
for clock in sys.argv[1:]:
 folder=Path('dist/sealed')/clock
 for role in ('lancer','vanguard'):
  target=out/(clock+'-'+role+'.tsv.zst')
  paths=sorted(folder.glob(role+'-*.gz'))
  assert len(paths)==(152 if clock=='40' else 150),len(paths)
  with subprocess.Popen(['zstd','-q','-4','--long=25','-f','-o',str(target)],stdin=subprocess.PIPE) as process:
   digest=hashlib.sha256()
   for file in paths:
    line=file.stem.encode()+b'\t'+gzip.open(file).read()+b'\n'
    digest.update(line);process.stdin.write(line)
  assert not process.returncode
  with subprocess.Popen(['zstd','-dc',str(target)],stdout=subprocess.PIPE) as process:
   assert hashlib.file_digest(process.stdout,'sha256').digest()==digest.digest()
  print(target,target.stat().st_size,digest.hexdigest(),flush=True)
