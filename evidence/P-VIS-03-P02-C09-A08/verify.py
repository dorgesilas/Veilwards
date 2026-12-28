"""Reduce paired replays and enforce A07's authority and safety gates."""
import ast
import csv
import gzip
import json
import statistics
import subprocess
from math import cos, dist
from pathlib import Path

DIST = Path('dist')
A07_ACTIONS = ('088702a769d30298ce3e6ae09c0c484bd36a724e:'
               'evidence/P-VIS-03-P02-C09-A07/A07/actions.csv')
baseline = subprocess.check_output(['git', 'show', A07_ACTIONS], text=True)
a07 = {(r['key'], r['action']):r for r in csv.DictReader(baseline.splitlines())}


def save(path, rows):
    with path.open('w', newline='') as file:
        writer = csv.DictWriter(file, fieldnames=rows[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def cue_rows(key, role, frames):
    for i, frame in enumerate(frames):
        if not frame['ledger']:
            continue
        attack, hit, damage = frame['ledger']
        at = frame['at']
        enemy = frame['target']
        assert enemy == hit['targetId'] and at == frame['t'], key
        old = a07[key, str(attack['actionId'])]
        assert float(old['time']) == round(at,4) and int(old['target']) == enemy
        assert float(old['damage']) == damage['amount'], key
        window = [q for q in frames[i:] if q['t'] <= at+.9]
        allocation = frame['allocation']['slots']
        assert len(allocation)==len(frame['members']), key
        by_slot = {}
        for slot in allocation:
            j = slot['id']
            observed = [(t,p) for t in window for p in t['members'] if p['id']==j]
            active = [(t,p) for t,p in observed if p.get('at')==at and p['started']]
            assert all(p['enemy']==enemy for _,p in active), (key,j,'target')
            started = round(active[0][0]['t'],4) if active else None
            tail = next(((t,p) for t,p in observed if active and t['t']>active[-1][0]['t']), None)
            ended = bool(tail and tail[0]['t']>=active[-1][1]['end'] and
                         tail[1].get('reason') not in ('invalid','order'))
            expiry = None if ended else next(
                (p['reason'] for t,p in observed if (not active or t['t']>active[-1][0]['t']) and
                 p.get('reason') and (t['t']<=at+.25 or p['reason'] in ('invalid','order'))), None)
            strong = any(p['visible'][6]>.8 and (role!='lancer' or p['visible'][5]>.95) for _,p in active)
            info = dict(nearby=slot['nearby'], safe=slot['reason'] is None,
                        reserved=slot['reserved'], started=started, completed=ended, strong=strong,
                        during_draw=bool(active and active[0][1]['interruptedDraw']),
                        reason=slot['exclusion'] or expiry or
                               ('completed' if ended else 'interrupted' if slot['reserved'] else slot['reason']))
            if active:
                peak, value = max((p['visible'][6],t['t']) for t,p in active)
                # A visible return is measured from peak to 5% of the
                # existing stroke wave, across cue expiry when needed.
                settled = next((t['t'] for t,p in observed if t['t']>value and
                                abs(p['visible'][6])<=.05*peak and p['draw']>.95 and not p.get('preparedBlocked')), None)
                if ended and settled is not None and peak>.8:
                    info['recover_ms'] = round((settled-value)*1000)
            by_slot[j] = info

        yield dict(key=key,time=round(at,4),action=attack['actionId'],target=enemy,
                   damage=damage['amount'],a07_started=len(ast.literal_eval(old['started'])),
                   living=len(allocation),nearby=sum(m['nearby'] for m in by_slot.values()),
                   safe=sum(m['safe'] for m in by_slot.values()),reserved=sum(m['reserved'] for m in by_slot.values()),
                   started=sum(m['started'] is not None for m in by_slot.values()),
                   completed=sum(m['completed'] for m in by_slot.values()),
                   strong=sum(m['strong'] for m in by_slot.values()),
                   during_draw=sum(m['during_draw'] for m in by_slot.values()),
                   members=json.dumps(by_slot,separators=(',',':')))


def main():
    log = (DIST/'A08-checks.log').read_text().splitlines()
    assert len(log)==39, len(log)
    rows,actions,failures = [],[],[]
    out = DIST/'A08'
    for line in log[1:]:
        key,exact,rest = line.split(' ',2)
        _,mode,role = key.split('-')
        met = ast.literal_eval(rest[rest.index('{'):])
        (a07_hash,a07_rows),(digest,test),(m01_hash,m01_rows) = json.load(gzip.open(out/(key+'.gz')))
        assert digest==a07_hash==m01_hash and exact=='True', key
        assert len(test)==len(a07_rows)==len(m01_rows)
        max_base = 0
        for baseline in (a07_rows,m01_rows):
            for a,b in zip(test,baseline):
                assert [a[k] for k in ('paths','root','ledger','step')]==[b[k] for k in ('paths','root','ledger','step')], key
                assert [m['id'] for m in a['members']]==[m['id'] for m in b['members']], key
                max_base=max(max_base,*(dist(m['base'],n['base']) for m,n in zip(a['members'],b['members'])))
                if mode=='march':
                    assert all(all(m[k]==n[k] for k in ('root','weapon','boots','visible'))
                               for m,n in zip(a['members'],b['members'])), key
        assert max_base==0, key
        if mode=='march':
            assert test[-1]['root'][1]==11, key
        if mode=='close':
            assert any(r['step'] for r in test), key
        if mode=='loss':
            assert len(test[-1]['members'])==3, key
        if mode in ('rear','flank','front','lock'):
            assert not any(r['ledger'] or any(m['started'] or m['visible'][6] for m in r['members']) for r in test), key
        if mode=='lock':
            ids=[r['members'][0].get('lock') for r in test]
            assert ids[:30]==[1]*30 and ids[30:40]==[2]*10 and not any(ids[40:50])
            assert ids[55]==1 and ids[60] is None and ids[75]==2 and not any(ids[80:])
        if mode=='rear':
            assert cos(test[10]['members'][0]['visible'][2])<-.99
        if not rest.startswith('[]'):
            failures.append(key)
        rows.append(dict(key=key,ticks=len(test),authority=bytes(digest).hex(),
                         paths=test[-1]['paths'],hits=sum(e['event']=='hit' for r in test for e in r['ledger']),
                         max_base=max_base,blocked_frames=sum(any(m.get('preparedBlocked') for m in r['members']) for r in test),**met))
        actions.extend(cue_rows(key,role,test))

    assert len(actions)==len(a07)
    assert all(sum(r['key']==f'40-{mode}-{role}' for r in actions)>=4
               for mode in ('close','direct') for role in ('vanguard','lancer'))
    save(out/'summary.csv', rows)
    save(out/'actions.csv', actions)
    for role in ('vanguard','lancer'):
        data=[m for r in actions if r['key'].endswith(role) for m in json.loads(r['members']).values()]
        recovery=[m['recover_ms'] for m in data if 'recover_ms' in m]
        print(role,'visible return ms min/median/max',min(recovery),statistics.median(recovery),max(recovery),
              'starts during draw',sum(m['during_draw'] for m in data))
    print('pairs',len(rows),'ticks',sum(r['ticks'] for r in rows),'paths',sum(r['paths'] for r in rows))
    print('cues',len(actions),'starts',sum(r['started'] for r in actions),'completed',sum(r['completed'] for r in actions),
          'silent',sum(not r['started'] for r in actions),'strong actors',sum(r['strong'] for r in actions),
          'cues without a strong sample',sum(not r['strong'] for r in actions),
          'previously silent with a start',sum(r['started']>0 and not r['a07_started'] for r in actions))
    print('safety failures',failures)
    assert not failures


if __name__=='__main__':
    main()
