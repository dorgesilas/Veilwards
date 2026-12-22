const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert/strict');
const tag=process.argv[2],out='../f3',file=(tag==='c02'?'../par-delivery/':'dist/')+'Veilwards_P-VIS-02-P07-P01-'+tag.toUpperCase()+'_Solo.html';
function instrument(){
 const frames=window.framesTaken=[],s=state.squads[2];
 let ordered=false,finish=Infinity;
 setSelected(s.id);
 Object.assign(cameraRig,{x:0,z:0,span:7.9,yaw:0});resize();
 const point=project(9,terrain(9,8)+.025,8);
 window.target={x:point.x+playableView.left,y:point.y+playableView.top};
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 window.capture=(t,frameDelta)=>{
  if(s.route.length)ordered=true;
  if(!ordered||window.done)return;
  if(!s.route.length&&finish===Infinity)finish=state.time;
  c.width=canvas.width;c.height=canvas.height;
  ctx.drawImage(canvas,0,0,c.width,c.height);ctx.drawImage(fxLayer,0,0,c.width,c.height);
  const group=individualVisuals.get(s.id),stride=group?.captainStep??(typeof captainStrides==="undefined"?null:captainStrides.get(s));
  frames.push({t,frameDelta,sim:state.time,route:s.route.length,station:group?.hero&&[s.x+group.hero.x,s.z+group.hero.z],flag:group?.banner&&[s.x+group.banner.x,s.z+group.banner.z],heading:s.bodyHeading,cloth:bannerCloths.get(s.id)?.cloth.position.toArray(),anchor:s.z,off:group?.hero?.z,gait:stride?.gait,phase:stride?.localPhase??WALK_VISUAL_CACHES[0].get(s.id).phase+5.5-(stride?.balance||0)*8,span:cameraRig.span,png:c.toDataURL().split(',')[1]});
  if(state.time>finish+.32)window.done=true;
 };
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:748,height:402},offline:true});
 p.on('pageerror',e=>console.log(e.message));
 const raw=fs.readFileSync(file,'utf8');
 const html=raw.replace('scheduleFrame();\n})();','('+instrument.toString()+')();scheduleFrame();\n})();')
 .replace('   render(renderCapture);','   render(renderCapture);window.capture?.(t,frameDelta);');
 await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://localhost:3000/',{timeout:180000});
 await p.waitForFunction(()=>!!window.target,null,{timeout:220000});
 const target=await p.evaluate(()=>window.target);console.log(target);
 await p.mouse.click(target.x,target.y,{button:'right'});
 await p.waitForFunction(()=>framesTaken.length>0,null,{timeout:220000});
 console.log('order accepted');
 await p.waitForFunction(()=>window.done,null,{timeout:960000});
 const rows=await p.evaluate(()=>framesTaken);
 rows.forEach((r,i)=>{fs.writeFileSync(out+'/views/live-'+tag+'-'+i+'.png',Buffer.from(r.png,'base64'));delete r.png});
 fs.writeFileSync(out+'/log/live-'+tag+'.json',JSON.stringify(rows));
 console.log(rows.length,rows.at(-1));assert.equal(rows.at(-1).anchor,8);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
