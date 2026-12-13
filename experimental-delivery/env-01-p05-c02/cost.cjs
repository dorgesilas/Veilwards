// Diagnostic copy in memory only. Hash is the unmodified input Solo.
// Exclusive CPU wall times, no frame or readback inside a timed field switch.
const run=require('./browser.cjs');
function instrument(html){
 const c02=html.includes('function indexFootprints(');
 let wrap=['survey','bakeRoads','buildLandscape','deploy'];
 if(c02){
  wrap.push('structureShapes','plantShapes','indexFootprints','refreshFootprints','sandCoverage');
  html=html.replace(' const free=(x,z)=>',' window.edgeEnd=performance.now(); const free=(x,z)=>')
           .replace(' return {shapes,sites,plants,nodes,edges,hit,pockets,connected:seen};',
            ' window.cost.connectivity=performance.now()-window.edgeEnd;return {shapes,sites,plants,nodes,edges,hit,pockets,connected:seen};');
 }
 return html.replace("chooseField('beach',true);reset();",`
 window.cost={};
 function mark(f,key){
  return function(...args){const start=performance.now(),v=f(...args);window.cost[key]=(window.cost[key]||0)+performance.now()-start;return v}
 }
 ${wrap.map(k=>k+"=mark("+k+",'"+k+"');").join('\n')}
 chooseField('beach',true);reset();`);
}
run(720,450,async p=>{
 const build=await p.evaluate(()=>{lab.deploy(0,'idle');return lab.build});
 const rows=[];
 for(let i=-1;i<5;i++)for(const id of ['beach','wild','front']){
  const sample=await p.evaluate(id=>{
   window.cost={};const t=performance.now();lab.chooseField(id);const total=performance.now()-t;
   const {survey,buildLandscape,bakeRoads,deploy,sandCoverage=0,structureShapes=0,plantShapes=0,indexFootprints=0,connectivity=0,refreshFootprints=0}=window.cost;
   if(!bakeRoads||!survey||!buildLandscape||lab.solids&&(!connectivity||(!sandCoverage&&id==='beach')))throw Error('instrumentation');
   return {total,sandCoverage,otherRoad:bakeRoads-sandCoverage,shapes:refreshFootprints-indexFootprints,
    spatialIndexAndEdges:indexFootprints-connectivity,connectivity,terrainSurvey:survey,otherLandscape:buildLandscape-bakeRoads,
    deploy,otherSwitch:total-survey-buildLandscape-deploy-refreshFootprints};
  },id);
  if(i>=0)rows.push({i,id,...sample});
 }
 const means={};
 for(const {id} of rows){
  if(means[id])continue;
  const set=rows.filter(q=>q.id===id);
  means[id]=Object.fromEntries(Object.keys(set[0]).slice(2).map(k=>[k,set.reduce((s,r)=>s+r[k],0)/set.length]));
 }
 return {build,means,rows};
},false,instrument).catch(e=>{console.error(e);process.exitCode=1});
