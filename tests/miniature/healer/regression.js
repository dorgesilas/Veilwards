// Run after the unmodified C02 trials.js & drill.js.
(async()=>{
 const tag=process.argv[2],clocks=[[40],[20],[9,31,27,13,16,24,33,7]];
 const rows=[],results=[];
 for(const clock of clocks){
  for(const mode of 'solo close long fast pair trio early late kill switch loss ridge march'.split(' ')){
   const c=await testRun([mode,clock]);
   const releases=c.releases.map(a=>a.slice(0,2).join());
   if(new Set(releases).size!==releases.length||c.ground||c.err>.00001)throw Error('release/rig '+mode);
   if(!c.releases.every(r=>c.cues.some(([t,n,id])=>t===r[0]&&id===r[4])))throw Error('phantom');
   if(['early','late'].includes(mode)){
    const expected=c.interrupt.filter(([j,f,p])=>p&&f>=.5).map(a=>a[0]);
    const actual=c.releases.filter(r=>r[3]).map(r=>r[1]);
    if(String(expected.sort())!==String(actual.sort()))throw Error('interrupt');
   }
   results.push([mode,clock[0],structuredClone(c)]);
  }
  for(const fraction of [.499,.5,.501]){
   boot();tick(.04);let e=state.enemies[0];e.x=4;e.z=7;
   attackDummy(e);tick(.04);
   const b=individualVisuals.get(unit.id).members.get(0).bow,when=b.start+(b.end-b.start)*fraction;
   let i=0;while(state.time<when-1e-8)tick(Math.min(clock[i++%clock.length]/1000,when-state.time));
   if(!marchTo(2)||b.pending!==(fraction>=.5)||b.quick!==b.pending)throw Error('boundary '+fraction);
  }
  const steps=clock.length===1?[clock]:[[9,31],[27,13],[16,24],[33,7]];
  for(const mode of ['march','flank','crowd','ridge','close'])for(const role of ['vanguard','lancer','archer']){
   releases.length=0;
   const [digest,actions,poses]=await drill([mode,role,steps]);
   const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(poses)))).toString('hex');
   rows.push({mode,role,clock:clock[0],digest,actions,hash,shots:[...releases]});
  }
 }
 fs.writeFileSync('dist/'+tag+'-archer.json',JSON.stringify(results));
 fs.writeFileSync('dist/'+tag+'-drills.json',JSON.stringify(rows));
 console.log(tag,'passed',results.length,rows.length);
})().catch(e=>{console.error(e);process.exitCode=1});
