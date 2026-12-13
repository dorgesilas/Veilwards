const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('../steady-delivery/Veilwards_P-VIS-02-P02-C03_Solo.html','utf8');
const review=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=review.slice(review.indexOf('function probe(){'),review.indexOf('async function run(){'));
function trace(){
 const out={};
 for(const kind of ['lineup','army','battle']){
  lab.load(kind);
  const rows=out[kind]=[];
  const goals=state.squads.map(s=>[s.x,s.z]);
  for(let i=0;i<(kind==='lineup'?630:170);i++){
   if(kind==='lineup'&&[30,200,365].includes(i))state.squads.forEach((s,j)=>{
    const [x,z]=goals[j];
    applyLocalSquadAction(s.id,{type:'move',x:x+(i===200?1:0),z:z+(i===365?0:2)});
   });
   lab.advance(1);prepareIndividualVisuals(state.time);
   if(i%5)continue;
   rows.push({i,units:state.squads.flatMap(s=>!s.alive?[]:[...individualVisuals.get(s.id).members.values()].map(m=>
    [s.id,m.slot,s.x,s.z,m.off.x+(m.x||0),m.off.z+(m.z||0),m.heading,m.gait||0,m.lunge||0,s.strikeDir?.x||0,s.strikeDir?.z||0]))});
  }
 }
 return out;
}
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage({offline:true,viewport:{width:800,height:450}});
const html=source.replace('scheduleFrame();\n})();',()=> '('+probe+')();window.trace='+trace+';\n})();');
p.on('pageerror',console.error);
await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));await p.goto('http://localhost:3000/');
await p.waitForFunction(()=>!!window.trace);
fs.writeFileSync('../p03/base.json',JSON.stringify(await p.evaluate(()=>trace())));
}finally{await b.close();}
})();
