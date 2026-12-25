// Run against the assembled hook so a changed planner anchor fails the check.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html','utf8');
const section=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
const ctx=vm.createContext({formationSpears:true,infantryEnabled:true,infantryChoice:'equipped',
 infantryLab:()=>true,occupationProfiles:{},occupationOpen:()=>true});
vm.runInContext(section('let meleeLanes=true','let formationSpears=')+section('function occupationGoal(','function planOccupation('),ctx);
function goal(type,x,side,backup=false,archetype='regiment',nearby=[]){
 const m={home:{x,z:.34},isBackup:backup};
 ctx.occupationGoal({type,archetype,x:0,z:0},m,{rear:.31,reach:.25},{x:0,z:1},false,side,.7,[],null,nearby);
 return m;
}
for(const type of ['vanguard','knight','lancer']){
 for(const side of [-.31,0,.31])for(const x of [-.41,0,.41]){
  const m=goal(type,x,side);
  assert(Math.abs(m.goalX-x*.86)<1e-10);
  assert(Math.abs(m.goalZ-.627)<1e-10);
 }
}
// A diagonal shared target used to send the left rear station into its neighbor.
for(const sign of [-1,1]){
 const m={home:{x:sign*.41,z:-.34}};
 ctx.occupationGoal({type:'knight',archetype:'regiment',x:0,z:0},m,{rear:.31,reach:.25},{x:sign,z:1},true,0,.7,[],null,[]);
 assert(Math.abs(m.goalX-sign*.38)<1e-10&&m.goalZ>m.home.z);
}
assert.equal(goal('archer',0,.31).goalX,.31*.7);
assert.equal(goal('lancer',0,.31,true).goalX,.31*.7);
assert.equal(goal('vanguard',0,.31,false,'hero').goalX,0);
assert(goal('knight',0,0,false,'regiment',[{x:0,z:.627,clearance:.12}]).goalZ<.627);
vm.runInContext('meleeLanes=false',ctx);
assert.equal(goal('lancer',0,.31).goalX,.31*.7);
console.log('PASS assembled planner: three classes, lanes, depth, neighbor fallback, exclusions and historical gate');
