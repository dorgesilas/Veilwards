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

for(const scale of [1.06,1.14,1.22]){
 await p.evaluate(s=>{lab.scale(s);lab.kit('class');lab.load('lineup');lab.advance(24);lab.camera(8,5.8,4.2,0)},scale);
 await save('field-front-'+scale);
 await p.evaluate(()=>lab.camera(8,5.8,5.58,1.57));await save('field-side-'+scale);
 await p.evaluate(()=>{inspect(Math.PI/2,false);lab.camera(9,7,4.2,0)});await save('study-side-'+scale);
}
assert.deepEqual(data.errors,[]);fs.writeFileSync(dir+'/log/'+mode+'.json',JSON.stringify(data,null,2));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
