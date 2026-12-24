from pathlib import Path
import json,shutil,zipfile
gallery={
'Vanguard':'owner bran-front bran-angle bran-mirror bran-side bran-rear minimum-grip maximum-grip',
'Mira':'sleeves mira-front mira-angle mira-mirror mira-side mira-rear minimum maximum heal edit tint flash',
'Warband in motion':'line march move turn windup battle strike cooldown recovery knight',
'Regiment':'reg reg-front reg-angle reg-mirror reg-side field-march field-arrival field-attack field-recover field-reverse field-redirect'}
root=Path('delivery')
for group,names in gallery.items():
 for name in names.split():
  for tag in ['c01','c02']:
   f=Path('out/views')/(tag+'-'+name+'.png')
   shutil.copyfile(f,root/'views'/f.name)
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Veilwards · Captain closure</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:3vw;max-width:1410px;background:#101b28;color:#e6ebf0;font:16px/1.5 system-ui}
header,main{display:flex;gap:14px;align-items:center;justify-content:space-between}small,b{color:#dfb6f2;letter-spacing:.09em;font-size:13px;text-transform:uppercase}
h1{font:normal clamp(26px,4vw,46px) Georgia;margin:4px 0 14px}a,button{font:inherit;background:#22364b;border:none;border-radius:5px;color:inherit;padding:6px 12px;cursor:pointer;text-decoration:none}a,button[aria-pressed=true]{background:#dfb6f2;color:#19132c}button:hover{outline:1px solid white}
figure{margin:0;flex:1;min-width:0}img{display:block;width:100%;border-radius:7px;margin-top:7px}p{color:#c7d6e4;margin:12px 0}section{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}b{width:170px}button{font-size:14px}footer{border-top:1px solid #48627c;margin-top:20px;padding-top:10px}
@media(max-width:740px){header,main{display:block}figure{margin-top:16px}b{width:100%}header a{display:inline-block}}
</style>
<header><div><small>Veilwards &nbsp; / &nbsp; P07 · P02 · P03 · C02</small><h1>Captain closure</h1></div><a href="SOLO">Launch Training ↗</a></header>
<main><figure><small>C01 &nbsp; / &nbsp; Previous</small><img alt="Previous Training build"></figure><figure><small>C02 &nbsp; / &nbsp; Candidate</small><img alt="Correction candidate"></figure></main>
<p id=note></p><nav id=views></nav>
<footer>Use ← and → to compare views. The default scale is 80% for followers and 130% for captains. Minimum shows 70/100 and maximum shows 100/130.
<p>In Training, choose Battle to watch Kael’s second thrust and Mira’s heal. Choose Captains to reset. Expand Mira colors to edit the shared cloth. If local files are blocked, serve the extracted folder with <code>python3 -m http.server 8765 --bind 127.0.0.1</code> and open http://127.0.0.1:8765/review.html.</p></footer>
<script>
const buttons=[];let current=0;
for(const [group,keys] of Object.entries(GROUPS)){
 const row=document.createElement('section');views.append(row);row.append(document.createElement('b'));row.firstChild.textContent=group;
 for(const id of keys.split(' ')){
 const b=document.createElement('button');row.append(b);buttons.push(b);
 b.textContent=(id.startsWith('field-')?'Field · ':'')+id.replace(/^(mira|bran|field|reg)-/,'').replace('-',' ').replace(/^./,x=>x.toUpperCase());
 b.onclick=()=>{
 current=buttons.indexOf(b);buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
 document.images[0].src='views/c01-'+id+'.png';document.images[1].src='views/c02-'+id+'.png';
 const clean=/^(mira-|bran-|reg-|strike|edit|tint|flash)/.test(id);
 note.textContent=group+'   /   '+b.textContent+'   ·   '+(clean?'Banners hidden for inspection. ':'Original banners visible. ')+(id==='edit'?'Temporary turquoise accent tests the cuff and shared sleeve channel. ':'')+(id==='mira-angle'?'The staff crosses the face. See Mirror for the opposite angle.':'');
 };
 }}
 document.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))buttons[(current+buttons.length+(e.key==='ArrowRight'?1:-1))%buttons.length].click()});
 buttons[0].click();
</script></html>"""
solo=next(root.glob('*Solo.html'))
(root/'review.html').write_text(html.replace('SOLO',solo.name).replace('GROUPS',json.dumps(gallery)))
with zipfile.ZipFile(root/solo.name.replace('Solo.html','review.zip'),'w',8) as z:
 for f in [root/'review.html',root/'REVIEW.md',solo,*sorted((root/'views').glob('*.png'))]:z.write(f,f.relative_to(root))
print(len(list((root/'views').glob('*.png')))//2)
