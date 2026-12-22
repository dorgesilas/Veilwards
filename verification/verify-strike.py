import json
a,b=[json.load(open(p)) for p in ['log/old-strike.json','log/van-strike.json']]
assert a['state']==b['state'] and a['m']['hand']==b['m']['hand'] and a['m']['props']==b['m']['props']
print('Matched strike',b['i'],b['m']['swing'],b['m']['error'])
