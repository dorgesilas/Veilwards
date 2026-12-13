// Run from a source checkout, e.g. node ../stability/unaffected.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const hash=v=>require('node:crypto').createHash('sha256').update(v).digest('hex');
const harness=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=harness.slice(harness.indexOf('function probe(){'),harness.indexOf('async function run(){'));
const src=fs.readFileSync('dist/Veilwards_P-VIS-02-P02-C03_Solo.html','utf8');
const html=src.replace('scheduleFrame();\n})();',()=> '('+probe+')();\n})();')
.replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,',`
  if(!imported||type!=='vanguard'){
   const key=type+'/'+(enemy?'enemy':hero?'hero':imported?'equipped':!ordinary&&archetype==='regiment'?'leader':'other');
   (window.track[key]??=[]).push([m.id,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,angle+yaw,pitch+tilt,roll]);
  }
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,`)
.replace('submitInfantry(style,i,x+k*(px*co+pz*si),y+k*py,z+k*(pz*co-px*si),k,angle,pitch,outline,roll)',`if(type==='lancer')(window.track.lancerSections??=[]).push([i,x,y,z,k,px,py,pz,angle,pitch,roll]);
  submitInfantry(style,i,x+k*(px*co+pz*si),y+k*py,z+k*(pz*co-px*si),k,angle,pitch,outline,roll)`);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:800,height:450},offline:true}),d={sha256:hash(src),samples:{},errors:[]};
  p.on('pageerror',e=>d.errors.push(e.message));
  await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
  await p.goto('http://localhost:3000/');
  await p.waitForFunction(()=>!!window.lab);
  for(const kind of ['lineup','walk','fight','showcase']){
   const [a,b]=await p.evaluate(kind=>{
    window.track={};
    if(kind==='showcase')lab.show();else lab.load(kind);
    lab.advance(kind==='walk'?45:kind==='fight'?23:6);
    return [false,true].map(on=>{
     lab.carry(on);window.track={};lab.sample(true,0,false);return window.track;
    });
   },kind);
   assert.ok(JSON.stringify(a)===JSON.stringify(b),kind);
   assert.ok(a.lancerSections?.length);
   d.samples[kind]={counts:Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v.length])),c02:hash(JSON.stringify(a)),c03:hash(JSON.stringify(b))};
  }
  assert.deepEqual(d.errors,[]);
  console.log(JSON.stringify(d,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
