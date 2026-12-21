import json,statistics
runs=[json.load(open(f'log/mobile{n}.json'))for n in (1,2,3)]
for d in runs:
 assert d['hashes']==runs[0]['hashes'] and not d['errors']
 assert [r['pair'][0]['state']for r in d['rows']]==[r['pair'][0]['state']for r in runs[0]['rows']]
for phase in ['fight','move']:
 for j in [0,1]:
  groups=[[r['pair'][j]['frame']['synchronized']for r in d['rows'] if r['phase']==phase]for d in runs]
  t=statistics.median(sum(groups,[]))
  print(phase,j,'run medians',[round(statistics.median(g),1)for g in groups],'pooled median ms',round(t,1),'fps',round(1000/t,3))
for j in [0,1]:
 print('planner',j,statistics.median([x for d in runs for x in d['replays'][j]['times']]))
