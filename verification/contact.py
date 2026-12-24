from fit import *
guard=ConvexHull(B[60:144]).equations
for scene in ['battle','reg']:
 k,s,a,h=next(rows('c01',scene))
 t=np.linalg.inv(matrix([s])[0])@matrix([a])[0]
 hand=np.unique(A[A[:,3]==6,:3],axis=0)@t[:3,:3].T+t[:3,3]
 inside=hand[np.all(hand@guard[:,:3].T+guard[:,3]<0,axis=1)]
 print(scene,'C01 first ordinary sword, distinct mitten vertices inside guard',inside)
 assert len(inside)
