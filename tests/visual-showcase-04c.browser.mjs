import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const origin='http://veilwards-showcase.test/';
const output=process.env.SHOWCASE_CAPTURE_DIR;
const builds=['../showcase-04b-delivery/Veilwards_Visual_Showcase_04B.html','../dist/Veilwards_Visual_Showcase_04C.html'];

const probe=`
window.bannerFrames=(settings={},phases=false,turn=false)=>{
 for(const [key,value] of Object.entries(settings))$(key).value=value;
 applyShowcaseAppearance();
 if(turn)for(const squad of state.squads.filter(squad=>squad.archetype==='hero')){
  squad.route=[{x:squad.x-1,z:squad.z+1}];
  stepMarchRoute(squad,.06,marchProfile(squad),squad.speed);
  squad.bodyHeading=squad.heading;
 }
 const supports=new Map();
 showcasePresentation.drawBanner=(part,family,type,color,id,x,y,z,heading,scale)=>{
  const pieces=[];
  const record=(shape,px,py,pz,sx,sy,sz,...rest)=>{
   pieces.push({px,py,pz,sx,sy,sz});
   part(shape,px,py,pz,sx,sy,sz,...rest);
  };
  drawShowcaseBanner(record,family,type,color,id,x,y,z,heading,scale);
  supports.set(id,{family,type,pieces,x,y,z,heading,scale});
 };
 renderer.render=()=>{};
 const renderScene=window.originalDraw;
 try{render(null,showcasePresentation);}finally{
  renderer.render=renderScene;
  showcasePresentation.drawBanner=drawShowcaseBanner;
 }
 return [...supports].map(([id,support])=>{
  const {family,type,pieces,x,y,z,heading,scale}=support;
  const entry=bannerCloths.get(id),[pole,bar]=pieces;
  const [cx,cy,cz]=entry.cloth.position.toArray(), co=Math.cos(heading),si=Math.sin(heading);
  const hem=((cx-x)*si+(cz-z)*co)/scale;
  const hemX=((cx-x)*co-(cz-z)*si)/scale;
  const min=Math.min(...[hem,...Array.from({length:9},(_,row)=>hem+entry.positions[row*6+2])]);
  let waveMin=Infinity,waveMax=-Infinity;
  if(phases){
   // 1.63 is 163/100. Sweep the joint period of the two wave components.
   for(let frame=0;frame<=2400;frame++){
    bannerTime=frame/2400*200*Math.PI/(5.1*showcaseVisuals.bannerSpeed);
    deformBanner(entry,id,showcaseVisuals.bannerAmplitude,showcaseVisuals.bannerSpeed);
    for(let row=0;row<=8;row++){
     waveMin=Math.min(waveMin,entry.positions[row*6+2]);
     waveMax=Math.max(waveMax,entry.positions[row*6+2]);
    }
   }
  }
  return {id,family,type,pole,bar,hem,hemX,min,waveMin,waveMax,heading,
   top:(cy-y)/scale, bottom:(cy-y)/scale-entry.design.height,
   width:entry.design.width,height:entry.design.height,
   pin:[entry.positions[2],entry.positions[5]],yRotation:entry.cloth.rotation.y,
   triangles:entry.cloth.geometry.index.count/3};
 });
};
window.originalDraw=renderer.render;
window.showcasePhoto=({focus,yaw,span,time=0,animated=true})=>{
 const [x,,z]=focus?world(focus[0],0,focus[1]):[cameraRig.x,0,cameraRig.z];
 Object.assign(cameraRig,{x,z,yaw:yaw??cameraRig.yaw});
 showcaseVisuals.bannerAnimated=animated;
 state.time=0;bannerTime=time;
 const submit=renderer.render;
 if(span)renderer.render=function(stage,view){
  if(view===camera){
   const aspect=canvas.clientWidth/canvas.clientHeight;
   camera.left=-span*aspect/2;camera.right=span*aspect/2;
   camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();
  }
  return submit.call(this,stage,view);
 };
 try{render(null,showcasePresentation);return canvas.toDataURL();}finally{renderer.render=submit;}
};
`;

test('VIS-04C clears the hanging cloth from its pole throughout the wave',async()=>{
 if(output)await mkdir(output,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let regimentBaseline;
 try{
  for(const [index,file] of builds.entries()){
   const corrected=index===1,label=corrected?'after':'before';
   const html=await readFile(new URL(file,import.meta.url),'utf8');
   const page=await browser.newPage({viewport:{width:1240,height:780}});
   const errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
   const body=html.replace('window.__VEILWARDS_SHOWCASE__={',probe+'\nwindow.__VEILWARDS_SHOWCASE__={');
   assert.notEqual(body,html);
   await page.route('**/*',route=>{
    if(route.request().url()===origin)return route.fulfill({body,contentType:'text/html'});
    external.push(route.request().url());return route.abort();
   });
   await page.goto(origin);
   const staticPose=await page.evaluate(()=>window.bannerFrames({bannerAmplitude:0}));
   const warbands=staticPose.filter(part=>part.family==='warband');
   assert.equal(warbands.length,5);
   assert.deepEqual([...new Set(warbands.map(part=>part.type))].sort(),['archer','healer','lancer','vanguard']);
   const regiment=staticPose.filter(part=>part.family==='regiment');
   if(corrected)assert.deepEqual(regiment,regimentBaseline);
   else regimentBaseline=regiment;
   for(const [settings,turned] of [
    [{bannerAmplitude:0},false],[{bannerAmplitude:.15},false],
    [{bannerAmplitude:.40,warbandWidth:1.2,warbandHeight:2,warbandPole:1.75},false],
    [{bannerAmplitude:.40,warbandWidth:.22,warbandHeight:.45,warbandPole:4.2,terrainLayout:'battlefield'},true]
   ]){
    const parts=await page.evaluate(([settings,turned])=>window.bannerFrames(settings,true,turned),[settings,turned]);
    for(const part of parts.filter(part=>part.family==='warband')){
     assert.equal(part.triangles,16);
     assert.ok(part.pin.every(value=>value===0));
     assert.equal(part.yRotation,part.heading);
     if(turned)assert.notEqual(part.heading,0);
     if(settings.warbandPole===1.75)assert.ok(part.bottom<0);
     if(corrected){
      assert.ok(part.hem+part.waveMin>part.pole.pz+part.pole.sz/2);
      assert.ok(Math.abs(part.hem-part.bar.pz)<part.bar.sz/2);
      assert.ok(Math.abs(part.top-part.bar.py)<part.bar.sy/2);
      assert.ok(Math.abs(part.hemX+part.width/2-part.bar.px)<1e-9);
      assert.ok(part.waveMax<=settings.bannerAmplitude+1e-7);
     }else{
      assert.ok(Math.abs(part.hem-part.pole.pz)<1e-9);
      if(settings.bannerAmplitude)assert.ok(part.waveMin<0&&part.waveMax>0);
     }
    }
   }
   await page.reload();
   if(output){
    const photo=async(name,view)=>{
     const data=await page.evaluate(view=>window.showcasePhoto(view),view);
     await writeFile(join(output,name+'-'+label+'.png'),Buffer.from(data.split(',')[1],'base64'));
    };
    await photo('tactical',{time:.32});
    const focus=[2.21,8.89],yaw=.50,span=2.15;
    await photo('banner-static',{focus,yaw,span,animated:false});
    await photo('banner-phase-a',{focus,yaw,span,time:.12});
    await photo('banner-phase-b',{focus,yaw,span,time:.83});
    await page.click('#weaponsTab');
    await page.selectOption('#weaponFamily','lance');
    for(const [region,value] of [['handle','#6a492c'],['preTip','#36adbc'],['tip','#f64b84']]){
     await page.locator('#weapon-lance-'+region+' [data-field="hex"]').fill(value);
    }
    const lanceView={focus:[5.62,9.10],yaw:.45,span:2.02};
    await photo('lance-tip',lanceView);
    if(corrected){
     await page.locator('#weapon-lance-tip [data-field="hex"]').fill('#37d3ae');
     await photo('lance-tip-alternate',lanceView);
    }
   }
   assert.deepEqual(errors,[]);
   assert.deepEqual(external,[]);
   await page.close();
  }
 }finally{await browser.close();}
});
