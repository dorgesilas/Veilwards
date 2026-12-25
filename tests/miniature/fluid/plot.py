"""Display identical time axes and stable individual IDs. Only game telemetry."""
from check import *
import analysis as a
import matplotlib.pyplot as plt
from math import degrees
fig, axes=plt.subplots(3,2,figsize=(11,8),layout='constrained')
palette=['#116458','#bd4e35','#774dc6','#b47a00','#1569bb']
def get(folder,name):
    return json.load(gzip.open(folder/('vanguard-'+name+'.json.gz')))
for col,(label,folder) in enumerate([('C03',audit.out),('C04',out)]):
    for row,(name,start,end,title) in enumerate([('jog',51,134,'Depth relative to center (tiles)'),
            ('march45',28,44,'Travel from initial offset (tiles)'),('reverse',38,68,'Facing change (degrees)')]):
        ax=axes[row,col]
        rs=get(folder,name)
        ticks=range(start,end+1)
        if row:
            last=max(i for i in ticks if a.dist(rs[start]['root'][:2],rs[i]['root'][:2])<1e-6)
            ax.axvspan(start,last,color='#e8eef3')
        else:
            for i in ticks:
                if rs[i]['cmd']:ax.axvline(i,color='#bbc7d0',lw=1)
        for j,c in enumerate(palette):
            def value(i):
                m=rs[i]['members'][j]
                def relative(k):return a.sub(a.pos(rs[k]['members'][j]),rs[k]['root'][:2])
                if row==0:return m['off'][1]
                if row==1:return a.dist(relative(i),relative(start))
                return sum(degrees(a.wrap(a.yaw(rs[k]['members'][j])-a.yaw(rs[k-1]['members'][j]))) for k in range(start+1,i+1))
            ax.plot(ticks,list(map(value,ticks)),color=c,label=str(j),lw=1.7,marker='.' if row else None)
        ax.set_ylim([(-.58,.95),(-.03,.58),(-215,215)][row])
        ax.set_xlim(start,end)
        ax.set_title(label+'   /   '+['Repeated probing','Moving diagonal','Reversal'][row],loc='left',weight='bold')
        if not col:ax.set_ylabel(title)
        ax.spines[['top','right']].set_visible(False)
        ax.grid(axis='y',color='#ccc',alpha=.5)
        ax.set_xlabel('Simulation tick  ·  40 ms')
axes[0,0].legend(ncol=5,loc='upper right',fontsize=8,framealpha=.9)
fig.suptitle('Vanguard    /    Colors follow soldiers 0–4. Vertical lines mark orders. Shading marks a stationary center.',fontsize=12)
fig.savefig(out/'motion.png',dpi=144)
