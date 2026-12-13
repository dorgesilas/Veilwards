import json
s=json.load(open('motion/stability.json'))['frames']
print(len(s))
for kind in ['march','turn','fight','idleReplay','movingReplay','preset','tactical']:
 g=[f for f in s if f['kind']==kind]
 def bounds(a):return [round(min(a),6),round(max(a),6)]
 print(kind,len(g),'gait/heading/swing',[bounds([f['after'][k] for f in g])for k in ['gait','angle','swing']])
 if kind in ['march','turn']:
  for t in ['before','after']:
   print(t,[bounds([f[t][key][i] for f in g]) for key,i in [('grip',0),('tip',0),('grip',1)]])
 if kind=='march':
  print('gaits',[(f['index'],round(f['after']['gait'],3))for i,f in enumerate(g)if i==0 or f['after']['gait']!=g[i-1]['after']['gait']])
  print('velocities',[round((b['after']['z']-a['after']['z'])*12,3)for a,b in zip(g,g[1:])])
for scale in [1.06,1.14,1.22]:
 g=[f for f in s if f['scale']==scale and not f['after']['swing']]
 print(scale,'nonattack',len(g))
 for t in ['before','after']:
  print(t,[(key,max(f[t][key][0] for f in g)-min(f[t][key][0] for f in g)) for key in ['grip','tip']])
print('worst',max(f[side]['worst']for f in s for side in ('before','after')),'count',sum(f[side]['count']for f in s for side in ('before','after')))
