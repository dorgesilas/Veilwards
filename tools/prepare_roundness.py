"""P03. Sparse restyling of the existing welded head and two helmet shells."""
from prepare_equipment import LAB, BASE, normal, unit, validate
from pathlib import Path
from hashlib import sha256
import math
import json

KIT='0514db004fe7e46251bbd2ef541cdae53b70834eb0819f39daa440ff6b938153'
# Preserve the neck seam and the original ring count. Coordinates are relative to the foot.
HEAD=[(.745,.116),(.806,.156),(.873,.151),(.935,.116),(.974,.061)]
CROWNS={
    'nasal':[(.848,.183,.181),(.879,.183,.181),(.884,.173,.171),
             (.946,.159,.157),(.997,.103,.102)],
    'brim':[(.843,.216,.213),(.861,.216,.213),(.888,.172,.170),
            (.949,.157,.155),(.993,.106,.105)]
}


def rounded_head(v):
    x,y,z=v[:3]
    if y<.21: return v[:6]  # original neck weld, also used by the tunic
    i=sum(y>t for t in [.26,.34,.42,.48])
    height,radius=HEAD[i]
    a=math.atan2((z-.0001)/.85,x)
    # A slightly shallower front than width. Use the same normal on color seams.
    c,s=math.cos(a),math.sin(a)
    ny=[-.67,-.22,.24,.67,.93][i]
    r=math.sqrt(1-ny*ny)
    return [radius*c,height-.5,.979*radius*s,c*r,ny,s*r]


def helmet_edit(part,old,name):
    rings={round(y-.5,5):(rx,rz,new) for (y,rx,rz),new in zip(old,CROWNS[name])}
    def point(v):
        x,y,z=v[:3]
        if round(y,5) in rings:
            rx,rz,(height,u,w)=rings[round(y,5)]
            return [x*u/rx,height-.5,z*w/rz]
        if x==z==0:
            return [0,.516 if name=='nasal' else .511,0]
        assert name=='nasal' and y in (.261,.392)
        return [x,.27 if y==.261 else .378,.154 if z<.15 else .18]
    pts=[point(v) for v in part['records']]
    vectors=[[] for v in pts]
    for j in range(0,len(part['indices']),3):
        tri=part['indices'][j:j+3]
        n=normal(*(pts[t] for t in tri))
        for t in tri:vectors[t].append(n)
    return [p+unit([sum(c) for c in zip(*ns)]) for p,ns in zip(pts,vectors)]


def main():
    raw=(LAB/'c02/soldier.json').read_bytes()
    kit=(LAB/'p02/equipment.json').read_bytes()
    assert sha256(raw).hexdigest()==BASE and sha256(kit).hexdigest()==KIT
    body=json.loads(raw)['parts'][0]
    profiles=json.loads((LAB/'p02/manifest.json').read_text())['profiles']
    hats=json.loads(kit)['helmets']
    def rounded(row):return [round(x,7) for x in row]
    edits={'head':[[i,*rounded(rounded_head(v))] for i,v in enumerate(body['records'])
                   if v[9]==2 and v[1]>.21]}
    for i,*v in edits['head']:body['records'][i][:6]=v
    stats={'torso':validate(body)}
    for name,hat in hats.items():
        edits[name]=[rounded(r) for r in helmet_edit(hat,profiles[name],name)]
        for v,row in zip(edits[name],hat['records']):row[:6]=v
        stats[name]=validate(hat)
    data=(json.dumps(edits,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
    info=dict(sha256=sha256(data).hexdigest(),base=BASE,kit=KIT,stats=stats,head=HEAD,crowns=CROWNS)
    (LAB/'p03/round.json').write_bytes(data)
    (LAB/'p03/manifest.json').write_text(json.dumps(info,indent=2,sort_keys=True)+'\n')
    print(info['sha256'],stats)


if __name__=='__main__':
    main()
