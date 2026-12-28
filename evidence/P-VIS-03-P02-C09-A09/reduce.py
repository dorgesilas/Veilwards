"""Compare A08, A09 and M01 controlled fixtures. Run from repository root."""
import ast
import csv
import gzip
import json
import math
from collections import Counter
from pathlib import Path

out=Path('dist/A09')
actions=[]
summary=[]
folds=Counter()
failures=[]
for line in Path('dist/check9.log').read_text().splitlines()[1:]:
    key,exact,rest=line.split(' ',2)
    clock,mode,role=key.split('-')
    spear=role=='lancer'
    if not rest.startswith('[]'):
        failures.append(key)
    met=ast.literal_eval(rest[rest.index('{'):])
    (u,a),(v,b),(w,c)=json.load(gzip.open(out/(key+'.gz')))
    assert exact=='True' and u==v==w and len(a)==len(b)==len(c),key
    for r,q,z in zip(a,b,c):
        for k in ('root','paths','ledger','step'):
            assert r[k]==q[k]==z[k],(key,k)
        assert len(r['members'])==len(q['members'])==len(z['members'])
        for m,n,h in zip(r['members'],q['members'],z['members']):
            assert m['id']==n['id']==h['id'] and m['base']==n['base']==h['base'],key
            if mode=='march':
                for k in ('root','boots','visible') if not spear else ('root','boots','visible','weapon'):
                    assert m[k]==n[k]==h[k],(key,k)
    if mode=='march':assert b[-1]['root'][1]==11
    if mode=='close':assert any(r['step'] for r in b)
    if mode=='loss':assert len(b[-1]['members'])==3
    if mode in ('rear','flank','front','lock'):
        assert not any(r['ledger'] or any(m['started'] or m['visible'][6] for m in r['members']) for r in b)
    if mode=='lock':
        ids=[r['members'][0].get('lock') for r in b]
        assert ids[:30]==[1]*30 and ids[30:40]==[2]*10 and not any(ids[40:50])
        assert ids[55]==1 and ids[60] is None and ids[75]==2 and not any(ids[80:])
    if mode=='rear':assert math.cos(b[10]['members'][0]['visible'][2])<-.99
    stats=dict(key=key,ticks=len(b),paths=b[-1]['paths'],digest=bytes(v).hex(),**met)
    for tag,frames in [('A08',a),('A09',b)]:
        drops=0
        if spear:
            for r,q in zip(frames,frames[1:]):
                before={m['id']:m['draw'] for m in r['members']}
                drops+=sum(before.get(m['id'],0)-m['draw']>.7 for m in q['members'])
        stats[tag+'_drops']=drops
        folds[tag]+=drops
    summary.append(stats)
    for i,r in enumerate(b):
        if not r['ledger']:continue
        attack,hit,damage=r['ledger']
        assert r['at']==r['t'] and r['target']==hit['targetId']
        row=dict(key=key,time=round(r['t'],4),action=attack['actionId'],enemy=r['target'],damage=damage['amount'])
        for tag,frames in [('A08',a),('A09',b)]:
            slots=frames[i]['allocation']['slots']
            counts=Counter()
            reasons=[]
            for slot in slots:
                j=slot['id']
                samples=[(q,m) for q in frames[i:] if q['t']<=r['t']+.8 for m in q['members'] if m['id']==j]
                active=[(q,m) for q,m in samples if m['started'] and m.get('at')==r['at']]
                counts['reserved']+=slot['reserved']
                if not active:
                    reason=slot['exclusion'] or next((m['reason'] for q,m in samples if m.get('reason')),'cancel')
                    reasons.append(f'{j}={reason}')
                    continue
                assert all(m['enemy']==r['target'] for q,m in active)
                counts['starts']+=1
                counts['diagonal']+=bool(active[0][1].get('angle'))
                strong=False
                compact=False
                for q,m in active:
                    if m['visible'][6]<=.4:continue
                    blade=m['weapon']
                    body=m['root']
                    fwd=(blade[12]-body[12])*body[8]+(blade[14]-body[14])*body[10]
                    if spear:
                        strong|=abs(blade[5])<.25 and fwd>.065
                        compact|=m['draw']<.5
                    else:
                        strong|=blade[5]<.25 and fwd>.11
                counts['stroke']+=strong
                counts['bash']+=compact and not strong
                if not strong:
                    reason=next((m.get('reason') for q,m in samples if q['t']>active[-1][0]['t'] and m.get('reason')),None)
                    reasons.append(f'{j}={reason or ("compact" if compact else "partial")}')
            for k in ['reserved','starts','stroke','bash','diagonal']:row[tag+'_'+k]=counts[k]
            row[tag+'_other']=' '.join(reasons)
        actions.append(row)

for name,rows in [('actions',actions),('summary',summary)]:
    with (out/(name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
print(len(summary),len(actions),sum(r['ticks'] for r in summary),sum(r['paths'] for r in summary),folds)
for role in ['vanguard','lancer']:
    subset=[r for r in actions if r['key'].endswith(role)]
    for tag in ['A08','A09']:
        print(role,tag,{k:sum(r[tag+'_'+k] for r in subset) for k in ['reserved','starts','stroke','bash','diagonal']})
print('minima',{k:min(r[k] for r in summary) for k in ['peer','boot','weapon','lowered']})
print('silent',[(r['key'],r['time']) for r in actions if not r['A09_starts']])
print('no full stroke',[(r['key'],r['time']) for r in actions if not r['A09_stroke']])
print('failures',failures)
assert len(summary)==38 and len(actions)==74 and not failures
