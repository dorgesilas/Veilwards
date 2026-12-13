// Simulation only, with rendering and GPU synchronization excluded.
require('./browser.cjs')(720,450,async(p,fields)=>{
 const rows=[];
 for(const id of (process.env.BASELINE?['wild']:fields)){
  rows.push(...await p.evaluate(id=>{
   lab.chooseField(id);const rows=[];
   for(const [count,mode] of [[0,'idle'],[100,'idle'],[200,'march'],[200,'combat']]){
    const blocks=[];
    for(let round=-1;round<3;round++){
     lab.deploy(count,mode);
     for(let j=0;j<60;j++)lab.tick(1/30);
     const start=performance.now();
     for(let j=0;j<300;j++)lab.tick(1/30);
     const ms=(performance.now()-start)/300;
     if(lab.state.units.some(u=>u.hp!==u.maxHp))throw Error('hp');
     if(round>=0)blocks.push(ms);
    }
    rows.push({id,count,mode,blocks,median:blocks.slice().sort((x,y)=>x-y)[1],hits:lab.state.hits});
   }
   return rows;
  },id));
 }
 return {rows};
}).catch(e=>{console.error(e);process.exitCode=1});
