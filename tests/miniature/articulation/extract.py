"""Keep aligned joint and weapon submissions around the two return windows."""
import gzip,json,sys
from pathlib import Path
D=Path('evidence/P-VIS-03-P03-C10')
D.mkdir(parents=True,exist_ok=True)
for tag in sys.argv[1:]:
    mixed=tag.startswith('mixed')
    with gzip.GzipFile(D/(tag+'.jsonl.gz'),'wb',mtime=0) as out:
        for frame in map(json.loads,open('dist/'+tag+'-recovery')):
            if frame['mode']!='rank':continue
            role=frame['role']
            melee=role in ('vanguard','lancer')
            start=2000 if role=='lancer' and mixed else 0
            if not start<=frame['ms']<=start+1020:continue
            focus=(2 if mixed else 0) if role=='vanguard' else 3
            ids=[focus,4] if melee else [4]
            frame['rows']=[r for r in frame['rows'] if r['i'] in ids]
            out.write((json.dumps(frame,separators=(',',':'))+'\n').encode())
