// Reconstructed from the user-supplied Independent Corrective Audit II report.
// This is not the unavailable original chronology.cjs. No registered tests run here.
// Usage: node chronology-reconstructed.cjs PATH_TO_CANDIDATE_FOLDER OUTPUT_JSON
const {readFileSync,writeFileSync}=require('node:fs'),{join,resolve}=require('node:path'),{createContext,runInContext}=require('node:vm'),assert=require('node:assert/strict');
const root=resolve(process.argv[2]);
const code=readFileSync(join(root,'tools/regression.test.mjs'),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');
const make=new Function('readFileSync','writeFileSync','join','createContext','runInContext','assert','test','kitRoot',code+'\nreturn cadence2e;')(readFileSync,writeFileSync,join,createContext,runInContext,assert,()=>{},root);
const plain=v=>JSON.parse(JSON.stringify(v));
function fixture(lock){
 const h=make(),a=h.a,s=a.getState();s.enemies=[];h.u.attack=99;
 for(let i=0;i<3;i++)a.recruit(0,'hero','archer');
 const [helper,first,second,distant]=a.squads();
 for(const [u,x,z] of [[helper,8,7],[first,6,7],[second,10,7],[distant,18,14]])Object.assign(u,{x,z,attack:99,heal:99,regenerationRate:0,route:[]});
 a.enterArmyDBNO(first);h.step(7.99);assert.equal(first.lifecycle,'dbno');assert.ok(Math.abs(first.resurrectionProgress-7.99/8)<1e-12);assert.equal(helper.assistTargetId,first.id);
 a.enterArmyDBNO(second);second.dbnoRemaining=.035;distant.ordinaryBusyRemaining=lock;
 return {...h,first,second,distant};
}
const results=[];
for(const lock of [.06,.02])for(const steps of [[.05],[.02,.03]]){
 const h=fixture(lock),s=h.a.getState();const initial=plain({time:s.time,phase:s.phase,speed:s.speed,paused:s.paused,training:s.training,expeditionRecovery:s.expeditionRecovery,squads:s.squads,enemies:s.enemies});
 for(const dt of steps)h.a.update(dt);
 const observed=plain({first:h.first,second:h.second,helper:h.u,distant:h.distant});
 results.push({lock,steps,initial,observed,summary:{first:h.first.lifecycle,second:h.second.lifecycle,dbnoRemaining:h.second.dbnoRemaining,resurrectionProgress:h.second.resurrectionProgress,respawnRemaining:h.second.respawnRemaining??null,helperTarget:h.u.assistTargetId??null},expected_chronological:{first:'active',second:'dbno',dbnoRemaining:.025,resurrectionProgress:.005,helperTarget:h.second.id,reason:'First completes after 10 ms; helper then assists second for 40 ms. Targets are 4 units apart; distant army is out of range.'}});
}
const out={provenance:'Reconstructed from supplied Independent Corrective Audit II text; original script/TAP unavailable',candidate_root:root,baseline_commit:'a362443c269e31483cda7c11c9292fdfd4e4152d',results};writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(results.map(r=>({lock:r.lock,steps:r.steps,...r.summary})),null,2));
