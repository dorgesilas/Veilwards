"""Diagnostic plots of measured positions only. No candidate simulation."""
from analysis import *
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import MultipleLocator
plt.rcParams.update({'font.size':10,'font.family':'DejaVu Sans','axes.spines.right':False,'axes.spines.top':False,
                     'axes.edgecolor':'#c3ced9','axes.labelcolor':'#3a4c61','text.color':'#142539','xtick.color':'#3a4c61','ytick.color':'#3a4c61'})
palette=['#263d59','#007f8c','#b44325','#8758ab','#bd830b']
fig,axs=plt.subplots(2,1,figsize=(11,6.1),sharex=True)
fig.subplots_adjust(hspace=.46,top=.80,bottom=.13,left=.095,right=.96)
fig.text(.06,.935,'The same soldier keeps changing destinations',fontsize=18,weight='bold')
fig.text(.06,.88,'Ground orders along x • same enemy at z = 8 • colored bands indicate member 1 in contact • 40 ms per tick')
for k,(ax,role) in enumerate(zip(axs,['vanguard','lancer'])):
    rows=load(role+'-jog');ticks=range(51,135)
    ax.set_title(role.title()+'   /   ID 1',loc='left',weight='bold')
    for i in ticks:
        if point(rows[i],1).get('facing'):ax.axvspan(i-.5,i+.5,color='#d4efeb',lw=0)
        if rows[i]['cmd']:
            ax.axvline(i,color='#938a85',lw=1,ls=':')
            ax.text(i+.4,.38,str(i),fontsize=9)
    ax.plot(ticks,[step(rows[i],1)['offset'][1] for i in ticks],drawstyle='steps-post',ls='--',lw=1.6,c=palette[2],label='Selected goal z')
    ax.plot(ticks,[pos(point(rows[i],1))[1]-rows[i]['root'][1] for i in ticks],lw=2.6,c=palette[1],label='Body z relative to root')
    ax.plot(ticks,[rows[i]['root'][1]-7 for i in ticks],lw=1.2,c=palette[0],label='Root z minus 7')
    ax.set(xlim=(51,134),ylim=(-.49,.5),ylabel='Tiles')
    ax.xaxis.set_major_locator(MultipleLocator(5))
    ax.grid(axis='y',alpha=.23)
axs[0].legend(loc='lower center',bbox_to_anchor=(.62,1.00),frameon=False,ncol=3)
axs[-1].set_xlabel('Tick   /   dashed vertical lines mark ground orders')
fig.savefig(out/'pull.png',dpi=145);plt.close(fig)
fig,axs=plt.subplots(2,3,figsize=(12.3,7.4))
fig.subplots_adjust(top=.8,wspace=.32,hspace=.42,bottom=.1)
fig.text(.07,.932,'Station paths during the authoritative pause',fontsize=18,weight='bold')
fig.text(.07,.874,'Stable member IDs • open circle at start • solid dot at last stationary tick • coordinates relative to squad center')
for k,role in enumerate(['vanguard','lancer']):
    for ax,(name,start,end,title) in zip(axs[k],[('rest45',0,9,'From rest    0–9'),('march45',28,37,'From march    28–37'),('combat',74,86,'At contact    74–86')]):
        seq=load(role+'-'+name)[start:end+1]
        for j,color in enumerate(palette):
            x,z=zip(*(sub(pos(point(r,j)),r['root'][:2]) for r in seq))
            ax.plot(x,z,'o-',lw=2,ms=2,c=color)
            ax.scatter([x[0]],[z[0]],s=65,edgecolors=color,facecolors='white',zorder=4)
            ax.scatter([x[-1]],[z[-1]],s=23,c=color,zorder=5)
            ax.text(x[0]+.04,z[0]+.055,str(j),color=color,weight='bold')
        ax.set(xlim=(-.72,.72),ylim=(-.63,.88),aspect='equal',ylabel=role.title()+'   /   z tiles')
        ax.grid(alpha=.25)
        ax.set_title(title,loc='left',fontsize=11,weight='bold')
        if k:ax.set_xlabel('x tiles')
fig.savefig(out/'paths.png',dpi=140);plt.close(fig)
fig,axs=plt.subplots(1,2,figsize=(11,4.5))
fig.subplots_adjust(top=.74,left=.09,right=.97,bottom=.17,wspace=.26)
fig.text(.06,.9,'A common turn without identical increments',fontsize=17,weight='bold')
fig.text(.06,.82,'Vanguard reversal • all offsets stay fixed • shading marks the route pause • first root translation at tick 56')
r=load('vanguard-reverse');t=range(38,60)
for ax in axs:
    ax.axvspan(38.5,55.5,color='#eaf0f4');ax.grid(axis='y',alpha=.3)
    ax.set_xlabel('Tick');ax.set_xlim(38,59);ax.xaxis.set_major_locator(MultipleLocator(3))
for j,c in enumerate(palette):
    y=[degrees(yaw(point(r[i],j)))%360 for i in t]
    axs[0].plot(t,y,lw=1.8,c=c,label=str(j))
    axs[1].plot(list(t)[1:],[b-a for a,b in zip(y,y[1:])],lw=1.8,c=c)
axs[0].plot(t,[degrees(r[i]['root'][2]) for i in t],'--',c='#17212e',lw=2,label='Root')
axs[0].set_ylabel('Yaw (degrees)');axs[1].set_ylabel('Yaw change (degrees / tick)')
axs[0].legend(ncol=3,fontsize=8,loc='lower right',frameon=False)
fig.savefig(out/'yaw.png',dpi=140)
