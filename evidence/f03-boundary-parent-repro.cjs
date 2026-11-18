const {readFileSync,writeFileSync}=require('node:fs'),{join}=require('node:path'),{createContext,runInContext}=require('node:vm'),assert=require('node:assert/strict');
const root='/workspace/work/Veilwards-git/versions/cf2-batch2f-corrective-01';
const code=readFileSync(join(root,'tools/regression.test.mjs'),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');
const make=new Function('readFileSync','writeFileSync','join','createContext','runInContext','assert','test','kitRoot',code+'\nreturn rescueLock2f;')(readFileSync,writeFileSync,join,createContext,runInContext,assert,()=>{},root);
const results=[];
for(const kind of ['ordinary','active'])for(const explicit of [false,true]){
 const h=make(kind,explicit),key=kind==='ordinary'?'ordinaryBusyRemaining':'activeSkillBusyRemaining';h.u[key]=.04;h.down.dbnoRemaining=.02;h.a.update(.05);
 const r={kind,explicit,dbno_initial:.02,lock_initial:.04,update:.05,lifecycle:h.down.lifecycle,dbno_remaining:h.down.dbnoRemaining,progress:h.down.resurrectionProgress,respawn_remaining:h.down.respawnRemaining??null};
 try{assert.equal(h.down.lifecycle,'respawning');assert.equal(h.down.resurrectionProgress,0);assert.equal(h.down.respawnRemaining,10);r.assertion='PASS';}catch(e){r.assertion='FAIL';r.reason=e.message;}
 results.push(r);
}
writeFileSync('/workspace/work/f03-boundary-parent-reproduction.json',JSON.stringify({parent:'48d66d1a8043c1f1e94d35c427643b274c388466',results},null,2)+'\n');console.log(JSON.stringify(results,null,2));assert.equal(results.filter(r=>r.assertion==='FAIL').length,4,'all four follow-up defects must reproduce');
