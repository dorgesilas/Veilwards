// Run after trials.js. Isolate all changed Archer cases.
(async()=>{
 const records=[],gate=personalRange;
 for(const clock of [[20],[40],[9,31,27,13,16,24,33,7]])for(const mode of ['solo','switch']){
  const denied=[];
  personalRange=(s,m,a,p)=>{
   const ok=gate(s,m,a,p);
   if(!ok){
    const x=p?p.x+MAP_CENTER.x:s.x+m.off.x,z=p?p.z+(H-1)/2:s.z+m.off.z;
    denied.push([a.at,a.id,m.slot,state.time,p?'emit':'start',Math.hypot(x-a.x,z-a.z)]);
   }
   return ok;
  };
  const result=await testRun([mode,clock]);
  const prior=JSON.parse(fs.readFileSync('dist/P03-C03-archer.json')).find(r=>r[0]===mode&&r[1]===clock[0])[2];
  const missing=prior.releases.filter(r=>!result.releases.some(q=>q[0]===r[0]&&q[1]===r[1]));
  if(!missing.every(r=>denied.some(d=>d[0]===r[0]&&d[2]===r[1])))throw Error('unexplained release');
  records.push({mode,clock,denied,missing});
 }
 console.log(JSON.stringify(records));
})().catch(e=>{console.error(e);process.exitCode=1});
