import gzip,json,math
for build in ['slim','parity']:
    d=json.load(gzip.open(build+'.json.gz'))
    for key in ['lane','lancer']:
        nearest=(10,)
        rear=(10,)
        for i,r in enumerate(d[key]):
            for m in r['members']:
                w=m['weapon']
                for other in r['members']:
                    if other==m:continue
                    x,y,z=other['root'][12:15]
                    for k in range(101):
                        length=-.168+.00708*k
                        if not y-.01<=w[13]+w[5]*length<=y+.531:continue
                        pt=(math.hypot(w[12]+w[4]*length-x,w[14]+w[6]*length-z),i,m['id'],other['id'],length)
                        nearest=min(nearest,pt)
                        if not m['visible'][5] and m['id'] in (1,2):rear=min(rear,pt)
        print(build,key,'closest shaft sample, tick, member, peer, local y',nearest,'rear standby',rear)
        if build=='parity':assert rear[0]>.15
    for key in ['arrival','vanguard-ridge','lancer-ridge']:
        for i,r in enumerate(d[key]):
            if i and d[key][i-1]['travel'] and not r['travel']:
                print(build,key,i,'flag XZ, root step',math.dist(r['flag'][::2],d[key][i-1]['flag'][::2]),math.dist(r['root'][:2],d[key][i-1]['root'][:2]))
