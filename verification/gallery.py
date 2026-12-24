from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
root=Path(__file__).resolve().parents[1]
solo,=(root/'delivery').glob('*Solo.html')
rows="""pair|The paired Regiment|Two detachments, each with a leading pair and a trailing rider. Both flags use the existing Regiment renderer.
live|Training controls|Unmodified standalone. The preview panel counts figures only. The cards below belong to live squads.
tactical|Battlefield scale|Five native Warbands at the default 80% soldier and 130% Captain settings, with the preview in front.
roster|Regiment lineup|Native Vanguard, Lancer, Archer and Knight pairs from left to right. Mira’s healer Warband stands near the right flank.
knights|Foot and mounted|Native 100% foot Knights at the back, Mira in violet and six display riders in front. The native drill includes a wounded Knight.
scale|Size study|Foreground from left to right — Vanguard, Lancer, Archer, Knight, healer. The healer uses the Warband study model.
front|Front armor|Brass breast straps, face plates and sword-side clearance on dark tiles.
side|Profile|Short legs, chestnut coat, raised neck, bent knees and brass stirrups. The front rank overlaps in projection.
rear|Rear quarter|Crests, leather saddles, trimmed cloth and tails.
sun|Pale terrain|Bright palette substituted in the capture harness to check contrast.
sun-backup|Pale terrain with Backup|Two rear archers replace the third melee rider in each detachment. Bright capture palette.
tint|Alternate faction|Check saddlecloth, helm accents and flags against the base coat.
two|Two melee riders|Single detachment after the trailing rider leaves. Demonstration order only.
one|One melee rider|The remaining rider has stepped toward the center.
both|Paired Backup|Six riders in total. Spot the open helmets and quivers from behind.
backup|Three with Backup|Two melee riders lead a mounted archer.
duo|Two with Backup|One melee rider and the same rear archer regroup.
archer|Backup survivor|Only the archer remains. Its horse uses the same rig.
walk|Walk|Slowed preview at 24% of normal speed. Watch the four beats in Training.
trot|Trot|The same route at normal pace. Diagonal pairs share a beat.
turn|Reverse|A frame during the pivot. Flags turn with the detachment anchors.
grade|Slope|A 9.5% display ramp with terrain samples at the hooves. It has no collision or pathfinding role.
windup|Sword windup|The local attack cue raises the blade.
cut|Downward cut|The weapon follows the sword hand as the rider shifts forward.
recover|Recovery|The rider settles back into the saddle.
draw|Bow at draw|The nock, string and drawing hand meet on the near side.
loose|Release|The shaft leaves the string on the existing release cue. This demonstration creates no projectile or damage."""
views=[s.split('|') for s in rows.splitlines()]
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>Veilwards · Mounted Knight</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:clamp(12px,3vw,42px);max-width:1240px;background:#0c1924;color:#ebeee4;font:15px/1.5 system-ui}
header,nav,footer{display:flex;flex-wrap:wrap;align-items:center;gap:12px;justify-content:space-between}
h1{font:normal clamp(32px,5vw,56px) Georgia;margin:6px 0}small,output{color:#efc383;font:600 12px monospace;letter-spacing:.1em}
a,button,select{color:inherit;cursor:pointer;font:inherit;border-radius:6px;border:1px solid #436175;background:#183246;padding:9px 14px;max-width:100%}
header a{color:#0b2731;background:#9ce0ca;text-decoration:none;font-weight:700}
figure{margin:18px 0;background:#142a3c;border-radius:12px;overflow:hidden}
img{display:block;width:100%;aspect-ratio:2/1;object-fit:contain;background:#08131e}figcaption{padding:14px 18px}p,footer{color:#bcd0d7}
nav{justify-content:flex-start}button:hover,select:hover{border-color:#9ce0ca}footer{margin:20px 0;border-top:1px solid #345;padding-top:18px}
@media(max-width:520px){select{width:100%}nav{gap:6px}}
</style>
<header><div><small>VEILWARDS　 /　 P07 · P03 · P01</small><h1>Mounted Knight</h1></div><a href="SOLO?mounted">Open Training ↗</a></header>
<p>Visual prototype · Non-authoritative member count · Owner review pending</p>
<nav><select aria-label="Review view"></select><button id=prev>← Previous</button><button id=next>Next →</button><output></output></nav>
<figure><a id=large><img></a><figcaption aria-live=polite></figcaption></figure>
<footer>Use the arrow keys to browse. Select an image for its full resolution. <a href="README.txt">Review guide</a></footer>
<script>
const views=DATA,pick=document.querySelector('select'),img=document.querySelector('img');
views.forEach(([id,title],i)=>pick.add(new Option(title,i)));
function show(n){
 const i=(n+views.length)%views.length,[id,title,text]=views[i];pick.selectedIndex=i;
 img.alt=title;img.src=document.getElementById('large').href='views/'+id+'.png';
 document.querySelector('figcaption').textContent=text;
 document.querySelector('output').textContent=(i+1)+' / '+views.length;
}
pick.onchange=()=>show(pick.selectedIndex);
document.getElementById('prev').onclick=()=>show(pick.selectedIndex-1);
document.getElementById('next').onclick=()=>show(pick.selectedIndex+1);
document.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(pick.selectedIndex+(e.key==='ArrowRight'?1:-1))}};
show(0);
</script></html>""".replace('DATA',json.dumps(views)).replace('SOLO',solo.name)
guide="""VEILWARDS    /    Mounted Knight    /    P07 P03 P01
Source f141ff1e23ca228b6e358ccc139e7a8e19a483d8

Extract the whole archive. Open review.html and select Open Training. If your browser restricts local pages, run python3 -m http.server 8000 --bind 127.0.0.1 from this folder and open http://127.0.0.1:8000/review.html in a WebGL2 browser. The Solo file also works independently. Choose Mounted Knight preview in Training.

Start with the six-rider pair. Single switches to one detachment. Step through 3, 2, 1 with and without Backup. Reset returns to the original view. Close, Side and Wide reframe the group. Lineup adds study figures for size. Use the minus button to fold the controls.

Choose Walk then March for the slow gait. Toggle Walk off for trot. Try Reverse or Move here followed by a ground tap. One tap directs the entire preview. Orders stay inside the review area. Slope starts a short climb on a synthetic ramp. Reset before comparing flat ground.

Attack loops local sword and bow cues. Hold pose pauses only the preview. Tint and Flash test cloth. Exit removes the preview and returns to ordinary Training. The live squads remain active and their HUD values apply only to them.

The path is scripted. It can cross active units or scenery. Tight turns can slide, and the longer horse silhouette and sword extend beyond the old body depth. The gallery combines controlled camera captures with one standalone screen. The two pale views use a capture-only ground palette. No mechanical conversion, new unit, network support or integration is included.
"""
with ZipFile(solo.with_name(solo.name.replace('Solo.html','review.zip')),'w') as z:
 def add(path,data):z.writestr(ZipInfo(path),data,compress_type=ZIP_DEFLATED,compresslevel=9)
 add('review.html',html);add('README.txt',guide);add(solo.name,solo.read_bytes())
 for name,*_ in views:add('views/'+name+'.png',(root/('live.png' if name=='live' else 'views/'+name+'.png')).read_bytes())
