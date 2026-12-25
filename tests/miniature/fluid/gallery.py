"""Make a portable evidence viewer from rendered frame sheets. No game code."""
import base64,json,sys
from pathlib import Path
root=Path('evidence/P-VIS-03-P02-C04')
html="""<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>Veilwards · C04 movement review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d1721;color:#eef3f7;font:16px/1.5 system-ui,sans-serif}
main{max-width:1000px;margin:auto;padding:clamp(14px,3vw,36px)}
header,nav,section,footer,.control{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,footer{justify-content:space-between}header{padding-bottom:14px;border-bottom:1px solid #31404e}
small{display:block;color:#a8bacd;font-size:13px}strong{letter-spacing:.12em;font-size:13px}
h1{font-size:clamp(24px,4vw,36px);margin:.4em 0 .6em;font-weight:580;letter-spacing:-.025em}
nav{margin-bottom:18px}button,select{font:inherit;background:#213245;color:inherit;border:1px solid #3e5367;
border-radius:7px;padding:9px 14px;cursor:pointer;max-width:100%}
button:hover,select:hover{border-color:#82dfce}button:disabled{opacity:.45}
button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #97e2d1}
section{flex-wrap:nowrap;align-items:start}article{flex:1;min-width:0}h2{font-size:16px;font-weight:550;margin:0;padding:9px 14px;background:#243445}
article:last-child h2{color:#99efdc;background:#153d3c}
.frame{width:100%;position:relative;overflow:hidden;background:#162231}img{position:absolute;width:600%;max-width:none;display:block}
.control{margin-top:18px;flex-wrap:nowrap}input{flex:1;min-width:0;accent-color:#95e5cf}output{font-variant-numeric:tabular-nums;color:#95e5cf}
footer{margin:8px 0 22px}p{color:#d3e0eb;max-width:74ch;margin:12px 0}
@media(max-width:590px){section{gap:5px}h2{font-size:12px;padding:8px}select,button{font-size:14px;padding:9px}nav{gap:6px}}
</style>
<main><header><strong>VEILWARDS</strong><small>Training Ground &nbsp; / &nbsp; P-VIS-03 &nbsp; / &nbsp; P02-C04</small></header>
<h1>Formation movement</h1>
<nav><select id=kind aria-label="Test sequence"></select><select id=role aria-label="Unit"><option value=vanguard>Vanguard</option><option value=lancer>Lancer</option></select>
<select id=view aria-label="Camera"><option value=detail>Close view</option><option value=RTS>RTS view</option></select></nav>
<section><article><h2>C03 &nbsp; · &nbsp; Baseline</h2><div class=frame><img alt="C03 captured frame"></div></article>
<article><h2>C04 &nbsp; · &nbsp; Fluid formation</h2><div class=frame><img alt="C04 captured frame"></div></article></section>
<div class=control><button id=prev aria-label="Previous sample">←</button><input type=range min=0 value=0 id=bar aria-label="Matched sample"><button id=next aria-label="Next sample">→</button></div>
<footer><output id=clock></output><small id=count></small></footer>
<p id=hint></p>
<small>Drag the slider or use the arrow keys. Each pair shows the same simulation tick, with the camera following the squad center. Time between samples varies. Captures include the latest command tick and destination.</small></main>
<script>
const sheets=FRAMES;
const info={
 jog:['Repeated probes',10,'Watch the three soldiers away from the target between 2.60 and 5.32 seconds. The center barely moves.'],
 march45:['Moving diagonal',12,'From tick 28 to 37 the center holds. Follow the corners of the formation through the first step.'],
 reverse:['Reversal',14,'The center turns in place until tick 56. Follow weapon direction as each soldier changes facing.'],
 pocket:['Sustained contact',9,'Watch the two soldiers nearest the target through the short changes of direction.'],
 late:['Retreat',12,'Follow the pair finishing a strike while the others leave, then check the final spacing.'],
 inside:['Boundary hit · Vanguard',8,'A real action occurs at tick 418. The target leaves range the next tick. Check the lead sword at ticks 423 and 424.'],
 feint:['Boundary hit · Lancer',8,'A real action occurs at tick 228. The target leaves range the next tick. Check the lead spear at ticks 233 and 234.']
};
const get=id=>document.getElementById(id);
const [kind,role,view,bar,prev,next]=['kind','role','view','bar','prev','next'].map(get);
for(const [name,[title]] of Object.entries(info))kind.add(new Option(title,name));
let selected;
function show(){
 const i=+bar.value,t=selected.ticks[i];
 const height=view.value==='detail'?271:177;
 document.querySelectorAll('.frame').forEach(frame=>{
  frame.style.aspectRatio=(view.value==='detail'?324:194)+' / '+height;
  frame.firstChild.style.left=-100*(i%6)+'%';
  frame.firstChild.style.top=-(Math.floor(i/6)+40/height)*100+'%';
 });
 get('clock').textContent='Tick '+t+'   ·   '+(t*.04).toFixed(2)+' s';
 get('count').textContent='Sample '+(i+1)+' of '+selected.ticks.length;
 prev.disabled=i===0;next.disabled=i===selected.ticks.length-1;
}
function load(reset){
 const name=kind.value;
 role.disabled=['inside','feint'].includes(name);
 if(role.disabled)role.value=name==='inside'?'vanguard':'lancer';
 selected=sheets[role.value+'-'+name];
 bar.max=selected.ticks.length-1;
 if(reset)bar.value=info[name][1];
 get('hint').textContent=info[name][2];
 document.querySelectorAll('img').forEach((img,j)=>img.src=selected[view.value][j]);
 show();
}
kind.onchange=()=>load(true);role.onchange=view.onchange=()=>load(false);bar.oninput=show;
function advance(d){bar.value=+bar.value+d;show()}
prev.onclick=()=>advance(-1);next.onclick=()=>advance(1);
document.onkeydown=e=>{
 if(e.target.matches('input,select'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
};
load(true);
</script></html>"""
exec('series={'+Path('tests/miniature/fluid/frames.py').read_text().split('series={',1)[1].split('with browser(),')[0])
sheets={}
for name,ticks in series.items():
    for role in ('vanguard','lancer'):
        if (name,role) in [('inside','lancer'),('feint','vanguard')]:continue
        key=role+'-'+name
        item=sheets[key]={'ticks':ticks}
        for view in ('RTS','detail'):
            item[view]=[]
            for version in ('C03','C04'):
                path=root/f'{version}-{key}-{view}.jpg'
                assert path.exists(),path
                item[view].append('data:image/jpeg;base64,'+base64.b64encode(path.read_bytes()).decode() if len(sys.argv)>1 else path.name)
path=Path(sys.argv[1]) if len(sys.argv)>1 else root/'REVIEW.html'
path.write_text(html.replace('FRAMES',json.dumps(sheets,separators=(',',':'))))
print(path,path.stat().st_size)
