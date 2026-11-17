const auditRoot=process.argv[2]||'/workspace/cf2-audit/export';
const auditEvidence=require('path').join(__dirname,'evidence');require('fs').mkdirSync(auditEvidence,{recursive:true});
const fs=require('fs'),{join}=require('path'),{createContext,runInContext}=require('vm'),assert=require('assert/strict');
function load(root){const tests=[];const source=fs.readFileSync(join(root,'tools/regression.test.mjs'),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');const lib=new Function('readFileSync','writeFileSync','join','createContext','runInContext','assert','test','kitRoot',source+'\nreturn {makeHarness,cadence2e:typeof cadence2e==="function"?cadence2e:null,recovery2d,groupNetwork};')(fs.readFileSync,fs.writeFileSync,join,createContext,runInContext,assert,(name,fn)=>tests.push({name,body:String(fn)}),root);return {...lib,tests};}
const root=join(auditRoot,'versions/cf2-batch2e-02'),lib=load(root),results={};
let h=lib.cadence2e(),a=h.api,u=h.u,s=a.getState();s.training=false;s.run=a.createRun([0]);s.players=[0];s.phase='shop';s.wave=3;u.attack=1.7;
results.intermission={finish:a.finishRunEncounter(),phase:s.phase,checkpoint:s.run.checkpoint.squads[0].attack};
for(let i=0;i<40;i++)a.update(.05);
results.intermission.afterWait=u.attack;results.intermission.begin=a.beginNextRunEncounter();results.intermission.restored=a.getUnit(0).attack;
h=lib.cadence2e();a=h.api;u=h.u;s=a.getState();s.run=a.createRun([0]);u.damage=19;u.rate=1.12;delete u.cadenceStatVersion;s.expeditionRecovery={version:1,lastStandAvailable:false,phase:'last-stand',graceRemaining:0,pauseRemaining:1,activation:1,failureReason:null};
const cp=a.captureRunCheckpoint();results.oldLive={restored:a.restoreRunCheckpoint(cp),damage:a.getUnit(0).damage,rate:a.getUnit(0).rate,marker:a.getUnit(0).cadenceStatVersion??null,expectedDamage:19*2/1.12};
fs.writeFileSync(join(auditEvidence,'probes.json'),JSON.stringify(results,null,2));console.log(results);
const old=load(join(auditRoot,'versions/cf2-batch2d-02'));
const ph=old.recovery2d(),pa=ph.a;pa.getState().run=pa.createRun([0]);ph.wipe();ph.step(5);const actualOld=pa.captureRunCheckpoint();const nh=lib.cadence2e();
results.actualParentLive={parentDamage:ph.u.damage,parentRate:ph.u.rate,phase:ph.r().phase,restore:nh.api.restoreRunCheckpoint(actualOld),damage:nh.api.getUnit(0).damage,rate:nh.api.getUnit(0).rate,marker:nh.api.getUnit(0).cadenceStatVersion??null};
nh.api.advanceLastStand(5);results.actualParentLive.afterRecovery=nh.api.getUnit(0).damage;results.actualParentLive.interval=nh.api.ordinaryActionInterval(nh.api.getUnit(0));
assert.equal(results.intermission.afterWait,0);assert.equal(results.intermission.restored,1.7);assert.equal(results.actualParentLive.damage,19);assert.equal(results.actualParentLive.interval,2);
const adaptations=JSON.parse(fs.readFileSync(root+'/../../registry/registrations/cf2-batch2e-02/authorization.json')).modified_tests;
const changed=lib.tests.filter(t=>old.tests.find(o=>o.name===t.name)?.body!==t.body&&old.tests.some(o=>o.name===t.name));
assert.equal(changed.length,64);assert.deepEqual(changed.map(x=>x.name).sort(),Object.keys(adaptations).sort());
fs.writeFileSync(join(auditEvidence,'callbacks.json'),JSON.stringify(changed.map(t=>({name:t.name,before:old.tests.find(o=>o.name===t.name).body,after:t.body,reason:adaptations[t.name]})),null,2));
fs.writeFileSync(join(auditEvidence,'probes.json'),JSON.stringify(results,null,2));console.log(results);
results.stats=[];
for(const [arch,type] of [['hero','vanguard'],['hero','lancer'],['hero','archer'],['hero','healer'],['regiment','vanguard'],['regiment','lancer'],['regiment','archer'],['regiment','knight'],['lone','vanguard']]){
 const b=old.makeHarness(),c=lib.makeHarness();for(const x of [b,c]){x.api.reset();x.api.recruit(0,arch,type);}
 const bu=b.api.getUnit(0),cu=c.api.getUnit(0);assert.ok(Math.abs(cu.damage-bu.damage*2/bu.rate)<1e-10);assert.equal(cu.rate,2);results.stats.push({arch,type,oldATK:bu.damage,oldInterval:bu.rate,newATK:cu.damage,newInterval:cu.rate,dpsError:cu.damage/2-bu.damage/bu.rate});
}
results.payloads=[];
for(const owners of [1,2,4]){const row={owners};for(const [label,l] of [['parent',old],['candidate',lib]]){const q=l.makeHarness();q.api.reset(Array.from({length:owners},(_,i)=>i));for(let i=0;i<owners;i++){q.api.recruit(i,'hero','vanguard');q.api.recruit(i,'hero','healer');q.api.recruit(i,'regiment','vanguard');}const packet=q.api.packState();row[label]={armies:q.api.squads().length,bytes:Buffer.byteLength(JSON.stringify(packet)),cadenceBytes:Buffer.byteLength(JSON.stringify(packet.ordinaryById||{}))};}results.payloads.push(row);}
fs.writeFileSync(join(auditEvidence,'probes.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({stats:results.stats,payloads:results.payloads},null,2));
h=lib.cadence2e();a=h.api;u=h.u;s=a.getState();a.recruit(0,'hero','archer');const casualty=a.getUnit(1);Object.assign(casualty,{x:8,z:7,attack:99});a.update(.05);const busyAtStart=u.ordinaryBusyRemaining;a.enterArmyDBNO(casualty);a.update(.05);results.rescueExecution={busyAtStart,busyWhileAssisting:u.ordinaryBusyRemaining,helper:u.id,assistTargetId:u.assistTargetId,progress:casualty.resurrectionProgress};
fs.writeFileSync(join(auditEvidence,'probes.json'),JSON.stringify(results,null,2));console.log(results.rescueExecution);
h=lib.cadence2e();a=h.api;u=h.u;s=a.getState();u.attack=99;a.recruit(0,'hero','archer');const down=a.getUnit(1);Object.assign(down,{x:8,z:7,attack:99});a.skill(0,0);a.enterArmyDBNO(down);a.update(.05);results.rescueActiveSkill={busyWhileAssisting:u.activeSkillBusyRemaining,assistTargetId:u.assistTargetId,progress:down.resurrectionProgress};assert.ok(u.activeSkillBusyRemaining>0&&down.resurrectionProgress>0);
fs.writeFileSync(join(auditEvidence,'probes.json'),JSON.stringify(results,null,2));console.log(results.rescueActiveSkill);
