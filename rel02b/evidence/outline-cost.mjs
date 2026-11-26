// CPU-only comparison of selected-frame target bookkeeping with stubbed submissions.
// Usage: node outline-cost.mjs PREDECESSOR_CHECKOUT CORRECTED_CHECKOUT
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {createContext,runInContext} from 'node:vm';

const [previous,candidate]=process.argv.slice(2);
const roots=[previous,candidate];
const runs=roots.map(root=>{
 const engine=join(root,'src','engine');
 const assets=readFileSync(join(engine,'01_scene_assets_and_unit_meshes.part'),'utf8');
 const world=readFileSync(join(engine,'04_world_camera_and_rendering.part'),'utf8');
 const outline=assets.slice(assets.indexOf('const selectedOutlineMaskScene='),assets.indexOf('function draw(shape'));
 const main=world.includes('function submitBattlefieldScene()')
  ?world.slice(world.indexOf('function submitBattlefieldScene()'),world.indexOf('function submitCanvasEffects()'))
  :'function submitBattlefieldScene(){renderer.render(scene,camera);}';
 return runInContext(`
  class Scene{add(){}}
  class Color{
   constructor(value=0){this.value=value}
   set(value){this.value=value;return this;}
   equals(other){return this.value===other.value;}
  }
  class Vector2{set(x,y){this.x=x;this.y=y;return this;}}
  class Material{constructor(opts){Object.assign(this,opts);}}
  class RenderTarget{
   constructor(width,height){this.texture={};this.setSize(width,height);}
   setSize(width,height){this.width=width;this.height=height;}
  }
  const THREE={Scene,Color,Vector2,Mesh:class{},PlaneGeometry:class{},OrthographicCamera:class{},
   MeshBasicMaterial:Material,ShaderMaterial:Material,WebGLRenderTarget:RenderTarget};
  const net={frameRecovery:null},scene={},camera={},mobileShadowDevice=false;
  const canvas={clientWidth:480,clientHeight:270},autoRenderPixelRatio=()=>1;
  let outlineRestorePending=null,outlineRestoreError=null,framePhase='idle';
  let calls=0,clearColor=0x345678,clearAlpha=.42,target=null,face=0,level=0;
  const renderer={
   autoClear:true,getRenderTarget:()=>target,getActiveCubeFace:()=>face,getActiveMipmapLevel:()=>level,
   getClearColor:color=>color.set(clearColor),getClearAlpha:()=>clearAlpha,
   setClearColor(color,alpha){clearColor=color instanceof Color?color.value:color;clearAlpha=alpha;},
   getDrawingBufferSize(size){return size.set(480,270);},
   setRenderTarget(next,cube=0,mip=0){target=next;face=cube;level=mip;},
   render(){calls++;},clear(){}
  };
 `+outline+main+`
  selectedOutlineParts=1;
  (count)=>{
   calls=0;
   for(let i=0;i<count;i++){submitBattlefieldScene();renderSelectedOutline();}
   return [calls,target,clearColor,clearAlpha,renderer.autoClear,outlineRestorePending];
  };
 `,createContext({}));
});
const blocks=[[],[]];
for(let pair=0;pair<10;pair++){
 for(const i of pair%2?[1,0]:[0,1]){
  runs[i](3000);
  const count=10000,start=performance.now(),result=runs[i](count);
  blocks[i].push((performance.now()-start)*1000/count);
  assert.equal(JSON.stringify(result),JSON.stringify([30000,null,0x345678,.42,true,null]));
 }
}
const median=rows=>{const sorted=[...rows].sort((a,b)=>a-b);return (sorted[4]+sorted[5])/2;};
console.log(JSON.stringify({unit:'microseconds per selected frame with three stubbed draws',
  baseline:previous,candidate,blocks,median:blocks.map(median)},null,2));
