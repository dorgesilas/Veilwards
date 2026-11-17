import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';
const root=process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'..');
const tests=readFileSync(join(root,'tools/regression.test.mjs'),'utf8');
const prefix=tests.slice(tests.indexOf('const root='),tests.indexOf("test('pathfinder" )).replace(/^const root=.*$/m,'const root=kitRoot;');
const helpers=tests.slice(tests.indexOf('function makeTrainingHarness(){'),tests.indexOf('// A deliberately tiny DOM'));
const factory=new Function('kitRoot','readFileSync','join','createContext','runInContext','assert',prefix+helpers+'\nreturn {makeTrainingHarness};');
const {makeTrainingHarness}=factory(root,readFileSync,join,createContext,runInContext,assert);
const results=[];
for(const kind of ['hero','regiment'])for(const from of [{x:4,z:5},{x:6,z:5},{x:7,z:4},{x:12,z:4},{x:10,z:10}]){
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.ctx.renderTrainingEventLog=()=>{};
 a.recruit(0,kind,'vanguard',{position:from,select:true});h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';h.train.trainingSpawnAt(8,7);
 const e=a.enemies()[0],u=a.getUnit(0);if(kind==='regiment')a.getUnit(1).retired=true;
 a.action(0,{type:'attack',mode:'neutral',targetId:e.id,x:8,z:7});
 h.ctx.pfCalls=0;runInContext('const originalProbePf=pf;pf=(...args)=>{pfCalls++;return originalProbePf(...args)}',h.ctx);
 let min=Infinity,max=0,repaths=0,stalls=0,inRange=0,firstHit=null,lastRoute=u.route,displacement=0;
 for(let i=0;i<1200;i++){
  const x=u.x,z=u.z,d=Math.hypot(u.x-e.x,u.z-e.z);min=Math.min(min,d);max=Math.max(max,d);if(d<=u.range+.001)inRange++;
  a.update(.05);displacement+=Math.hypot(u.x-x,u.z-z);if(u.route!==lastRoute){repaths++;lastRoute=u.route}
  if(u.route.length&&Math.hypot(u.x-x,u.z-z)<1e-8)stalls++;
  if(firstHit===null&&u.mainActionCount>0)firstHit=(i+1)*.05;
 }
 results.push({kind,from,range:u.range,maxSpeed:a.marchMaxSpeed(u),enemySpeed:a.enemyMarchMaxSpeed(e),firstHit,hits:u.mainActionCount,minDistance:+min.toFixed(3),maxDistance:+max.toFixed(3),inRangeFrames:inRange,routeReplacements:repaths,pfCalls:h.ctx.pfCalls,stationaryPursuitFrames:stalls,distanceWalked:+displacement.toFixed(2)});
}
console.log(JSON.stringify(results,null,2));
