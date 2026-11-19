// Actual-engine reproduction of the user-supplied grace/respawn ordering defect.
// Usage: node grace-reproduction.cjs CANDIDATE_FOLDER OUTPUT_JSON
const {readFileSync,writeFileSync}=require('node:fs'),{join,resolve}=require('node:path'),{createContext,runInContext}=require('node:vm'),assert=require('node:assert/strict');
const root=resolve(process.argv[2]),code=readFileSync(join(root,'tools/regression.test.mjs'),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');
const make=new Function('readFileSync','writeFileSync','join','createContext','runInContext','assert','test','kitRoot',code+'\nreturn recovery2d;')(readFileSync,writeFileSync,join,createContext,runInContext,assert,()=>{},root);const plain=v=>JSON.parse(JSON.stringify(v));
const results=[];
for(const available of [true,false])for(const steps of [[.05],[.025,.025]]){
 const h=make(),s=h.a.getState();s.enemies=[];h.wipe();h.a.skipArmyDBNO(0,0);h.u.respawnRemaining=5.02;h.r().lastStandAvailable=available;h.r().activation=available?0:1;h.step(4.98);
 const initial=plain({time:s.time,squads:s.squads,recovery:h.r(),phase:s.phase,paused:s.paused,speed:s.speed});for(const dt of steps)h.a.update(dt);
 const observed=plain({time:s.time,squads:s.squads,recovery:h.r(),phase:s.phase,ended:s.ended});
 results.push({available,steps,initial,observed,summary:{phase:h.r().phase,army:h.u.lifecycle,alive:h.u.alive,time:s.time,respawnRemaining:h.u.respawnRemaining,pauseRemaining:h.r().pauseRemaining,lastStandAvailable:h.r().lastStandAvailable,activation:h.r().activation,ended:!!s.ended},expected:{phase:available?'last-stand':'failed',army:'respawning',alive:false,time:5,respawnRemaining:.02,pauseRemaining:available?4.97:0,lastStandAvailable:false,activation:1,ended:!available}});
}
writeFileSync(process.argv[3],JSON.stringify({baseline:'59e29738d337ccf129b96e5166c8a8ff9c2590e4',candidate_root:root,results},null,2)+'\n');console.log(JSON.stringify(results.map(({available,steps,summary})=>({available,steps,...summary})),null,2));
