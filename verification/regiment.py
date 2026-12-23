import json
def rows(name):
 for line in open('log/'+name+'.jsonl'):yield json.loads(line)
counts=dict(state=0,root=0,display=0,flag=0)
for i,(a,b) in enumerate(zip(rows('ref-reg'),rows('c01-reg'))):
 assert a[0]==b[0]
 counts['state']+=a[1]!=b[1]
 counts['flag']+=a[2]!=b[2]
 assert len(a[3])==len(b[3])
 for p,q in zip(a[3],b[3]):
  q.pop('blocked',None)
  q.pop('locked',None)
  counts['root']+=p['root']!=q['root']
  counts['display']+=p!=q
print(i+1,counts)
assert i==664 and not any(counts.values())
