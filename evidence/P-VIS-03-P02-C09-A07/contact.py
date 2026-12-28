"""Conservative axis intersection with the actual Training wisp robe/shoulder profiles."""
import math
profiles=[(1.06,[(.188,.035),(.190,.06),(.175,.17),(.154,.36),(.121,.58),(.106,.66)]),
          (1.04,[(.153,.57),(.184,.60),(.185,.64),(.154,.715),(.118,.737),(.107,.75)])]
def contained(w,x,z,spear):
 # Blades and spearheads only. Use inscribed 14-gon radii over the entire
 # possible stationary bob interval, independent of the target's yaw.
 lo,hi=(.415,.539) if spear else (.062,.305)
 for i in range(33):
  k=lo+(hi-lo)*i/32
  y=w[13]+k*w[5]
  d=math.hypot(w[12]+k*w[4]-x,w[14]+k*w[6]-z)
  if d>.105:continue
  for scale,rings in profiles:
   bottom,top=(y-.004)/.515,(y+.004)/.515
   if rings[0][1]>bottom or rings[-1][1]<top:continue
   radii=[]
   for (a,u),(b,v) in zip(rings,rings[1:]):
    if u<=top and v>=bottom:
     for t in [max(u,bottom),min(v,top)]:radii.append(a+(b-a)*(t-u)/(v-u))
   if d<min(radii)*scale*.515*math.cos(math.pi/14):return True
 return False
