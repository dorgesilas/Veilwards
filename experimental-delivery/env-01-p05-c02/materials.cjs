// Diagnostic follow-up to the single active material delta on Wilderness.
require('./browser.cjs')(720,450,async p=>p.evaluate(()=>{
 lab.deploy(0,'idle');lab.chooseField('wild');lab.render();
 lab.deploy(200,'march');Object.assign(lab.cameraRig,{x:0,z:0,span:21,yaw:-.39});
 for(let i=0;i<30;i++)lab.tick(1/30);
 for(let i=0;i<8;i++){lab.tick(1/30);lab.render()}
 const counts={};
 for(const [name,root] of Object.entries({all:lab.scene,land:lab.land.group,architecture:lab.architecture.group,nature:lab.nature.group})){
  const mats=new Set();root.traverseVisible(o=>{if(o.material)for(const m of [].concat(o.material))mats.add(m)});
  counts[name]={total:mats.size,transparent:[...mats].filter(m=>m.transparent).map(m=>m.opacity)};
 }
 return {counts};
})).catch(e=>{console.error(e);process.exitCode=1});
