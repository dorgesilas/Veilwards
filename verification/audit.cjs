const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict'),crypto=require('crypto');
const src=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=src.slice(src.indexOf('function probe(){'),src.indexOf('async function run(){'));
function audit(){
 window.compare=(active)=>{
  lab.load('lineup');infantryLineup('roster-fight');
  const s=state.squads.find(x=>x.type==='knight'),rows=[];
  if(active){mountedStart();mountedRoster(3,true);mountedAttack()}
  function save(label){
   render();
   rows.push({label,selected,hp:s.hp,damage:s.damage,count:s.soldiers,backup:phase2RegimentHasBackup(s),attack:s.attack,x:s.x,z:s.z,packed:lab.snapshot()});
  }
  save('native');changeTrainingUpgrade('regiment-archer-backup',1);save('upgrade');
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');save('casualty');
  $('trainingHeal').onclick();save('heal');
  for(let i=0;i<8;i++){lab.advance(18);save('fight')}
  if(active){$('trainingClearAll').onclick();if(mounted)throw Error('clear')}
  return rows;
 };
 window.examine=()=>{
  mountedStart();render();
  const snap=lab.snapshot(),report={},get=name=>mountedParts.get(name);
  const ident=()=>[...mountedParts.values()].map(b=>[b.geometry.id,b.material.id,b.instanceMatrix.array.length]).join('|'),initial=ident();
  const at=(name,i,v=new THREE.Vector3())=>{const m=new THREE.Matrix4();get(name).getMatrixAt(i,m);return v.applyMatrix4(m)};
  const counts=()=>[...mountedParts.values()].map(b=>[b.count,...b.instanceMatrix.array.slice(0,b.count*16)]).join('|');
  let f=mounted;
  const frame=()=>{
   rideStep(f,1/60);
   for(const b of mountedParts.values())b.count=0;
   for(let i=0;i<f.pairs;i++)for(const m of f.groups[i].slots)if(m.active)ridePose(f,f.groups[i],m);
  };
  function run(name,n){
   const r=report[name]={n,within:99,adjacent:99,hoofMin:99,hoofMax:0,slip:0,steadySlip:0,shadow:0,phase:0,step:0,grip:0,seat:0,nock:0,bow:0,bodyRatio:99,arrow:0,pole:0,halfWidth:0,peak:0,draw:0,releases:0,samples:[]};
   const box=new THREE.Box3(),horse=new THREE.Box3(),mat=new THREE.Matrix4(),v=new THREE.Vector3();
   const prev=new Map();
   for(let k=0;k<n;k++){
    frame();
    const list=f.groups.slice(0,f.pairs).flatMap(g=>g.slots.filter(m=>m.active));
    if(get('barrel').count!==list.length)throw Error('count');
    let a=0,h=0;
    for(const [i,m] of list.entries()){
     const old=prev.get(m);
     for(let j=0;j<i;j++){
      const t=list[j],d=Math.hypot(m.wx-t.wx,m.wz-t.wz);
      const key=Math.floor(i/f.count)===Math.floor(j/f.count)?'within':'adjacent';
      r[key]=Math.min(r[key],d);
      const co=Math.cos(f.yaw),si=Math.sin(f.yaw),x=m.wx-t.wx,z=m.wz-t.wz;
      r.bodyRatio=Math.min(r.bodyRatio,Math.hypot((x*co-z*si)/.224,(x*si+z*co)/.432))
     }
     if(old){r.step=Math.max(r.step,Math.hypot(m.wx-old.x,m.wz-old.z));r.phase=Math.max(r.phase,m.phase-old.phase);if(m.phase<old.phase)throw Error('phase')}
     for(const [j,p] of m.feet.entries()){
      const gap=at('hoof',4*i+j).y-p.ground;
      r.hoofMin=Math.min(r.hoofMin,gap);r.hoofMax=Math.max(r.hoofMax,gap);
      const last=old?.feet[j];
      if(last?.stance&&p.stance){
       const slip=Math.hypot(p.x-last.x,p.z-last.z);
       r.slip=Math.max(r.slip,slip);
       if(k>28&&(name==='walk'||name==='trot'))r.steadySlip=Math.max(r.steadySlip,slip)
      }
     }
     prev.set(m,{x:m.wx,z:m.wz,phase:m.phase,feet:m.feet.map(p=>({...p}))});
     r.shadow=Math.max(r.shadow,Math.abs(at('shade',i).y-m.ground));
     const body=at('barrel',i);
     r.seat=Math.max(r.seat,body.distanceTo(at(m.isBackup?'archer':'knight',m.isBackup?a:h)));
     if(m.isBackup){
      r.bow=Math.max(r.bow,at('bow',a).distanceTo(at('mitt',2*i)));
      r.nock=Math.max(r.nock,at('string',2*a,new THREE.Vector3(0,1,0)).distanceTo(at('mitt',2*i+1)));
      if(get('arrow').count===f.pairs)r.arrow=Math.max(r.arrow,at('arrow',a).distanceTo(at('mitt',2*i+1)));
      if(m.arrow?.at===f.clock)r.releases++;
      a++;
     }else r.grip=Math.max(r.grip,at('sword',h++).distanceTo(at('mitt',2*i+1)));
     r.peak=Math.max(r.peak,m.gesture.swing);r.draw=Math.max(r.draw,m.gesture.draw);
    }
    const g=f.groups[0],px=g.x+.32*Math.cos(f.yaw)-.277*Math.sin(f.yaw),pz=g.z-.32*Math.sin(f.yaw)-.277*Math.cos(f.yaw);
    if(prev.has(g)){const last=prev.get(g);r.pole=Math.max(r.pole,Math.hypot(px-last.x,pz-last.z))}
    prev.set(g,{x:px,z:pz});
    if(k%15===0)r.samples.push([k,f.speed,list[0].trot,list[0].phase,list[0].feet.map(p=>+p.stance).join('')]);
    if(f.yaw===0&&f.pairs===2&&k%3===0){
     for(const [key,b] of mountedParts)if(b.count&&b.count%2===0&&key!=='shade'&&key!=='ramp'){
      for(let i=0;i<b.count/2;i++){
       b.getMatrixAt(i,mat);
       const p=b.geometry.attributes.position;
       for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(mat);v.x-=f.groups[0].x;v.z-=f.groups[0].z;
        box.expandByPoint(v);r.halfWidth=Math.max(r.halfWidth,Math.abs(v.x));
        if(['barrel','neck','tail','thigh','shin','hoof'].includes(key)&&i<f.count**-1*b.count/2)horse.expandByPoint(v);
       }
      }
     }
    }
   }
   if(!box.isEmpty()){r.bounds=[box.min.toArray(),box.max.toArray()];r.horse=horse.getSize(new THREE.Vector3()).toArray()}
   r.end=[f.x,f.z,f.yaw,f.speed,f.groups[0].slots.filter(m=>m.active).map(m=>m.id)];
  }
  run('idle',60);f.pace=.24;mountedOrder(0,5);run('walk',100);f.pace=1;run('trot',55);
  mountedOrder(4,3);run('redirect',68);mountedOrder(-2,1);run('reverse',105);run('arrival',270);
  function reset(){mountedStart();updateMounted();f=mounted}
  reset();mountedAttack();run('melee',132);mountedRoster(3,true);run('backup',134);
  for(const b of [true,false]){
   reset();for(const n of [3,2,1,3]){mountedRoster(n,b);run((b?'archer':'ordinary')+n+(n===3&&f.clock?'return':''),60)}
  }
  reset();mountedRoster(2,true);run('backupTwo',60);mountedRoster(3,true);run('backupRestore',75);
  reset();rideAction('ramp');updateMounted();run('grade',150);
  reset();f.pairs=16;f.pace=.24;mountedOrder(0,4);run('crowd',70);
  const ms=[];for(let i=0;i<6;i++){const t=performance.now();for(let j=0;j<60;j++)frame();ms.push((performance.now()-t)/60)}
  report.cpu48=ms;
  reset();render();const matrices=counts();render();report.repeat=matrices===counts();
  report.cache=initial===ident();report.isolated=snap===lab.snapshot();
  mountedStop();render();report.clear=[...mountedParts.values()].every(b=>!b.count&&!b.visible);
  return report;
 };
}
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage({offline:true,viewport:{width:844,height:390}});
p.on('pageerror',e=>console.error(e.message));
let html;
await p.route('http://localhost:3000/',r=>r.fulfill({contentType:'text/html',body:html}));
const open=async(file,fn)=>{
 html=fs.readFileSync(file,'utf8').replace(' finishBannerFrame();',' window.drawControl?.();finishBannerFrame();').replace('scheduleFrame();\n})();',()=>probe+';probe();('+fn.toString()+')();\n})();');
 await p.goto('http://localhost:3000/',{timeout:180000});
 await p.waitForFunction(()=>!!window.lab,null,{timeout:120000});
};
const candidate='dist/Veilwards_P-VIS-02-P07-P03-P01_Mounted_Knight_Solo.html';
const save=(name,r)=>fs.writeFileSync('../mount/verification/log/'+name+'.json',JSON.stringify(r,null,1));
if(process.argv[2]==='perf'){await perf(open,p,save,candidate);return}
for(const [name,file] of [['p01',candidate],['c02','../mount/base.html']]){
 await open(file,audit);
 if(name==='p01'){
  const a=await p.evaluate(()=>examine());save('poses',a);
  assert(a.repeat&&a.isolated&&a.clear&&a.cache&&a.backup.releases>0);
  assert(a.arrival.end[3]===0&&a.trot.steadySlip<1e-5);
 }
 const rows=await p.evaluate(active=>compare(active),name==='p01');
 for(const r of rows){r.sha=crypto.createHash('sha256').update(r.packed).digest('hex');delete r.packed}
 save(name,rows);
}
assert.deepEqual(JSON.parse(fs.readFileSync('../mount/verification/log/p01.json')),JSON.parse(fs.readFileSync('../mount/verification/log/c02.json')));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
function bench(){
 let foot=0,groups=0;
 window.drawControl=()=>{
  if(!foot)return;
  for(let j=0;j<groups;j++){
   const u=groups===1?0:j-.5;
   for(let i=0;i<foot;i++){
    const x=u+(i?(i%2?-.328:.328):0),z=2+(i===0?0:i<3?.31:-.31);
    soldier(x,0,z,'#91b9b3',0,false,'knight',state.time,0,false,1,0,false,null,0,0,renderAppearance,null,'regiment',false,null,0,0,null,true);
   }
   drawIndependentBanner({id:900000+j,type:'knight',archetype:'regiment',heading:0},u+.32,0,1.723,'#91b9b3',null,renderAppearance);
  }
 };
 window.measureRun=(kind,n)=>{
  const candidate=typeof mountedStart==='function',mixed=kind==='mixed',crowd=kind==='crowd';
  lab.load(crowd?'army':'lineup');
  if(mixed)infantryLineup('roster-fight');
  if(!mixed&&!crowd)$('trainingClearAll').onclick();
  groups=crowd?16:kind==='one'?1:2;foot=n;
  if(candidate){
   mountedStart();mounted.pairs=groups;mountedRoster(3,mixed||crowd);
   if(mixed)mountedAttack();else if(crowd)mountedOrder(0,5);
  }
  const frames=[];
  for(let i=0;i<6;i++){
   const start=performance.now(),steps=i===0?(mixed?6:crowd?55:1):2;lab.advance(steps);
   if(candidate)updateMounted();
   const updateMs=(performance.now()-start)/steps;lab.camera(9,mixed||crowd?7:8.5,mixed||crowd?11:4,.15);
   const s=lab.sample(true);s.updateMs=updateMs;
   if(i>=2)frames.push(s)
  }
  return {kind,n,groups,live:state.squads.length,frames,device:lab.device};
 };
}
async function perf(open,p,save,candidate){
 const out=[];
 for(const file of ['../mount/base.html',candidate]){
  await open(file,bench);
  for(const kind of ['one','pair','mixed','crowd'])for(const n of file===candidate||['mixed','crowd'].includes(kind)?[0]:[5,3]){
   const result=await p.evaluate(([k,n])=>measureRun(k,n),[kind,n]);
   result.build=file===candidate?'P01':'C02';out.push(result);save('perf',out);
   console.log(result.build,kind,n,result.frames[0].calls,result.frames[0].triangles);
  }
 }
}
