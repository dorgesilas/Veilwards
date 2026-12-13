const routes=require('./routes.json');
require('./browser.cjs')(550,340,async(p,fields)=>{
 const rows={};
 for(const id of fields){
  rows[id]=await p.evaluate(({id,points})=>{
   lab.chooseField(id);lab.deploy(200,'idle');
   const {W,H,crags,heights}=lab.grid,g=lab.solids,origin={x:27,z:12};
   const ok=(x,msg)=>{if(!x)throw Error(id+' '+msg)};
   ok(W===55&&H===25&&lab.selection.id===id,'dimensions');
   const deployments=lab.state.units.map(u=>[u.x,u.z]);
   const cliff=new Set(crags.flat().map(t=>t.join()));
   const grid=[],edges=[],paths={},gates=[],widths=[],pockets=new Set(g.pockets.map(t=>t.join()));
   const mv=[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
   const clear=(x,z)=>!lab.blocked(x,z);
   const visit=[origin],reachable=new Set(['27,12']);
   for(const {x,z} of visit)for(const [dx,dz] of mv){
    const u=x+dx,v=z+dz,k=u+','+v;
    if(reachable.has(k)||!clear(u,v)||!clear(u,z)||!clear(x,v)||g.hit(x,z,u,v))continue;
    reachable.add(k);visit.push({x:u,z:v});
   }
   function leg(a,b){
    const ps=lab.pf(a,b);
    ok(ps.length||a.x===b.x&&a.z===b.z,'path '+JSON.stringify([a,b]));
    let prev=a;
    for(const q of ps){
     ok(!g.hit(prev.x,prev.z,q.x,q.z)&&clear(q.x,q.z)&&clear(q.x,prev.z)&&clear(prev.x,q.z),'crossing');
     prev=q;
    }
    return ps.map(q=>[q.x,q.z]);
   }
   let open=0;const zValues=[];
   for(let z=0;z<H;z++){
    let row='';
    for(let x=0;x<W;x++){
     const k=x+','+z,wall=cliff.has(k);
     ok(lab.blocked(x,z)===(wall||g.nodes.has(k)),'mask');
     row+=wall?'#':pockets.has(k)?'!':clear(x,z)?'.':'x';
     if(wall)ok(heights[z][x]>lab.visibleHeight(x,z)+.4,'sunken cliff '+k);
     if(!clear(x,z))continue;
     zValues.push(heights[z][x]);open++;ok(reachable.has(k),'unreachable');leg(origin,{x,z});
     for(const [dx,dz] of [[0,1],[1,0]])if(clear(x+dx,z+dz)&&g.hit(x,z,x+dx,z+dz))edges.push([x,z,x+dx,z+dz]);
    }
    grid.push(row);
   }
   ok(open===g.connected.size,'flood');
   for(const [x,z] of deployments)ok(reachable.has(Math.round(x)+','+Math.round(z))&&!g.hit(x,z),'spawn');
   for(const [x,z] of points.clearings)leg(origin,{x,z});
   for(const name of ['main','north','south','single']){
    let a;const path=[];
    for(const [x,z] of points[name]){
     const b={x,z};
     if(a)path.push(...leg(a,b));else path.push([x,z]);a=b;
    }
    paths[name]=path;
   }
   for(const [x,z] of points.cross){
    let low=z,high=z;
    while(clear(x,low-1)&&!g.hit(x,low,x,low-1))low--;
    while(clear(x,high+1)&&!g.hit(x,high,x,high+1))high++;
    widths.push({x,z,low,high,span:high-low+1});
   }
   for(const site of lab.fields[id].sites)if(site.type==='gate'){
    const x=Math.round(site.x),z=Math.round(site.z);
    if(Math.abs(site.angle)>65){
     const path=leg({x:x-1,z},{x:x+1,z});
     ok(path.some(([a,b])=>a===x&&b===z),'closed gate '+site.label);
     gates.push({name:site.label,path});
    }
   }
   return {grid,edges,deployments,paths,gates,widths,cliffs:cliff.size,terrain:W*H-cliff.size,eligible:open+g.pockets.length,open,pockets:g.pockets,
    heightRange:[Math.min(...zValues),Math.max(...zValues)],solids:g.shapes.length,props:lab.nature.stats().instances,modules:lab.architecture.stats().modules};
  },{id,points:routes[id]});
  const r=rows[id];console.error(id,r.open,r.gates,r.widths);
 }
 return {rows};
}).catch(e=>{console.error(e);process.exitCode=1});
