const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex');
const dir=__dirname,mode=process.argv[2],movie=mode==='movie',old=mode==='historical';
const file=old?'../arc-delivery/Veilwards_P-VIS-02-P04-C01_Solo.html':'dist/Veilwards_P-VIS-02-P05_Solo.html',source=fs.readFileSync(file,'utf8'),h=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
let html=source.replace('scheduleFrame();\n})();',()=>`(${probe})();
window.view=on=>{
 if(typeof silhouetteFinish!=='undefined')silhouetteFinish=on;
 const r=lab.sample(true,0,true);
 const actors=[...individualVisuals.values()].flatMap(g=>[...g.members.values()]);
 return {...r,draw:Math.max(0,...actors.map(m=>m.gesture?.draw||0)),swing:Math.max(0,...actors.map(m=>m.gesture?.swing||0)),arrows:actors.filter(m=>m.arrow).length,enemyHP:state.enemies.map(e=>e.hp)};
};
window.inspect=inspectInfantry;window.drill=infantryLineup;
})();`);
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const data={sha256:hash(source),samples:{},errors:[]};
try{
const p=await b.newPage({viewport:movie?{width:950,height:420}:{width:1440,height:720},offline:true});
p.on('pageerror',e=>data.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text())});
await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
await p.goto('http://localhost:3000/',{timeout:90000});await p.waitForFunction(()=>!!window.view,null,{timeout:90000});
await p.evaluate(()=>{performance.now=()=>10000;lab.load('lineup')});
data.build=await p.evaluate(()=>lab.frame());
async function save(key){
 for(const on of old?[false]:[false,true]){
 const r=await p.evaluate(v=>view(v),on);
 const img=Buffer.from(r.image,'base64');delete r.image;r.hash=hash(img);
 const id=(old?'pinned-':on?'p05-':'c01-')+key;
 fs.writeFileSync(dir+(movie?'/frames/':'/views/')+id+'.png',img);data.samples[id]=r;
 }
 console.log(key,data.samples[(old?'pinned-':'p05-')+key].draw);
}
if(movie){
 let n=0;
 for(const kind of ['parade','melee','archer']){
  await p.evaluate(k=>{lab.load('lineup');drill(k==='parade'?'parade':'volley');if(k==='parade')lab.advance(25)},kind);
  for(let i=0;i<(kind==='archer'?40:30);i++){
   await p.evaluate(k=>{
    lab.advance(3);const rows=lab.position();
    if(k==='parade')lab.camera(8.5,rows[0][4]-.25,7.15,0);
    else if(k==='melee')lab.camera(4.45,6.2,1.97,-.45);
    else lab.camera(12.45,6.38,2.62,.66);
   },kind);
   await save(String(n++).padStart(3,'0'));
  }
 }
}else{
 for(const [key,a] of [['front',0],['side',Math.PI/2],['rear',Math.PI],['oblique',-.68],['bare',0]]){
  await p.evaluate(([a,k])=>{inspect(a,false);lab.kit(k==='bare'?'none':'class');lab.camera(9,7,1.29)},[a,key]);await save('pair-'+key);
  if(!old){
   await p.evaluate(a=>{inspect(a,true);lab.camera(9,7,1.47)},a);await save('trio-'+key);
  }
 }
 await p.evaluate(()=>{lab.kit('class');lab.load('lineup');lab.advance(24);lab.resetView()});await save('tactical');
 if(!old){
 for(const scale of [1.06,1.14,1.22]){
  await p.evaluate(s=>{lab.scale(s);drill('mixed');lab.advance(24);lab.camera(8.5,5.75,7.45,0)},scale);await save('ranks-'+scale);
  await p.evaluate(()=>lab.camera(4.5,5.75,2.28,.18));await save('standard-'+scale);
  await p.evaluate(()=>lab.camera(12.5,5.75,2.4,-.28));await save('archers-'+scale);
 }
 for(const [key,angle]of [['front',0],['side',Math.PI/2],['rear',Math.PI],['quarter',.68]]){
 await p.evaluate(a=>{lab.scale(1.14);inspect(a,true);lab.camera(9.72,7,1.19)},angle);await save('archer-'+key);
 }
 await p.evaluate(()=>{lab.show();lab.advance(8);lab.palette();lab.camera(6.5,7.6,3.4,.14)});await save('colors');
 await p.evaluate(()=>lab.helmet());await save('metal');
 await p.evaluate(()=>lab.matte());await save('matte');
 }
}
assert.deepEqual(data.errors,[]);fs.writeFileSync(dir+'/log/'+mode+'.json',JSON.stringify(data,null,2));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
