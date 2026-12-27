"""Additional measurements from the final comparison ZIPs."""
from pathlib import Path
import gzip,json,math,zipfile,sys
from statistics import median,quantiles
out=Path('evidence/P-VIS-03-P02-C06')
def read(z,k,tag):
    return json.loads(gzip.decompress(z.read(k+tag+'.gz')))
def clock(c):
    info=json.loads((out/(c+'.json')).read_text())
    results=info['cases']
    print(c,len(results),'paired samples',sum(v['samples'] for v in results.values()),'window count',sum(v['windows'] for v in results.values()),'member skips',sum(v['skips'] for v in results.values()))
    print('C05 schedules max home error',max(v['viewer']['end'] for v in results.values() if 'viewer' in v))
    for role in ('vanguard','lancer'):
        with zipfile.ZipFile(out/(c+'-'+role+'.zip')) as z:
            def load(case,tag='B'):return read(z,role+'-'+case,tag)
            rev=load('reverse')
            idx=next(i-1 for i,r in enumerate(rev) if i>1 and r['cmd'])
            start=rev[idx]
            def centroid(r):
                return [sum(m['root'][i] for m in r['members'])/5 for i in (12,14)]
            still=[r for r in rev[idx:] if r['root'][:2]==start['root'][:2]]
            drift=max(math.dist(centroid(r),centroid(start)) for r in still)
            print(role,'stationary centroid drift',round(drift,6),'first response, travel',results[role+'-reverse']['onset'],results[role+'-reverse']['travel'])
            assert drift<.02
            for case in ['aboveWest','aboveEast','belowEast','belowWest']:
                rows=load(case)
                i=next(j for j,r in enumerate(rows) if j>1 and r['cmd'])
                a,b,d=[r['root'] for r in rows[i-2:i+1]]
                angle=math.degrees(math.remainder(d[3]-math.atan2(b[0]-a[0],b[1]-a[1]),math.tau))
                print(case,round(angle,3),results[role+'-'+case]['windows'])
            for case in ['near','rest90']:
                def separation(rows):
                    return min(math.dist(m['root'][12:15:2],p) for r in rows for m in r['members'] for p in r['peer'])
                pair=[separation(load(case,t)) for t in 'AB']
                print(role,case,'intergroup',pair)
                if case=='near':assert min(pair)>.24
            if role=='lancer':
                for case in ['inside','mixed','edge']:
                    rows=load(case)
                    overlap=sum(any(m.get('pivot') and abs(math.remainder(m['visible'][2]-m['heading'],math.tau))>.01 for m in r['members']) and any(m['committed'] for m in r['members']) for r in rows)
                    print(case,'early yaw alongside committed peer',overlap)
                if c=='40':
                    row=load('inside')[165]
                    assert not any(m.get('pivot') for m in row['members'])
                    print('arrival reentry 165 clear')
    print(info['counts'],info['limits'],info['metrics'])
if __name__=='__main__':
    for c in sys.argv[1:] or ['40','20','mixed']:clock(c)
    if (out/'profile.json').exists():
        report=json.loads((out/'profile.json').read_text())
        for job in ('reverse','idle','fight','traffic'):
            for tag,frames in zip('AB',report.get(job,[])):
                print(job,tag,[(round(median(a),2),round(quantiles(a,n=20,method='inclusive')[18],2)) for a in list(zip(*frames))[:4]])
