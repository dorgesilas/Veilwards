// Node host for the offline HTML. Actual Three geometry, camera and matrices.
// No browser, WebGL, layout or network. Tests advance the original loop explicitly.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const read=p=>fs.readFileSync(p,'utf8');
const three=await import(pathToFileURL('dist/three/three.module.min.js'));
const noop=()=>{},width=Number(process.env.VIEW_W)||800,height=Number(process.env.VIEW_H)||600;
const rect=()=>({width,height,left:0,top:0,right:width,bottom:height});
const handlers={},dom=new Map(),ink=[];
function context(){
 let path=[],stack=[];
 return new Proxy({globalAlpha:1,save(){stack.push([this.strokeStyle,this.lineWidth,this.globalAlpha])},
 restore(){if(stack.length)[this.strokeStyle,this.lineWidth,this.globalAlpha]=stack.pop()},
 beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.at(-1)?.push(x,y)},
 stroke(){if(this.strokeStyle==='#fff'||this.lineWidth===1.6)ink.push([this.globalAlpha,this.lineWidth,path,this.strokeStyle])},
 fillRect(){this.baseColor=this.fillStyle},measureText:s=>({width:String(s).length*7}),createLinearGradient:()=>({addColorStop:noop}),
 createRadialGradient:()=>({addColorStop:noop}),getImageData:()=>({data:new Uint8Array(4)})},
 {get:(o,k)=>o[k]??noop});
}
class Element{
 constructor(id=''){
  Object.assign(this,{parentElement:{},id,value:'',textContent:'',innerHTML:'',style:{setProperty:noop,removeProperty:noop},
   classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},children:[],options:[],
   width,height,clientWidth:width,clientHeight:height,getBoundingClientRect:rect,addEventListener:noop,
   removeEventListener:noop,setPointerCapture:noop,add:noop,append:noop,appendChild:noop,replaceChildren:noop,
   remove:noop,focus:noop,blur:noop,getContext:()=>this.ctx??=context(),closest:()=>null,contains:()=>false,tagName:'DIV'});
 }
 setAttribute(k,v){this[k]=String(v)}
 getAttribute(k){return this[k]}
 removeAttribute(k){delete this[k]}
 querySelectorAll(q){return q==='input'?[new Element(),new Element()]:q==='button'?(this.buttons??=Array.from(this.innerHTML.matchAll(/<button/g),()=>new Element())):[]}
 querySelector(q){return get(q)}
 click(){if(!this.disabled)this.onclick?.({target:this})}
}
function get(k){if(!dom.has(k))dom.set(k,new Element(k));return dom.get(k)}
const listen=(k,f)=>(handlers[k]??=[]).push(f);
Object.assign(globalThis,{window:globalThis,self:globalThis,VEILWARDS_BUILD_MODE:'solo',
 location:new URL('http://localhost/'),innerWidth:width,innerHeight:height,devicePixelRatio:1,
 Option:Element,HTMLElement:Element,HTMLInputElement:class{},HTMLSelectElement:class{},Element,
 document:{body:get('body'),documentElement:get('html'),activeElement:get('body'),createElement:()=>new Element(),
  getElementById:get,addEventListener:listen,removeEventListener:noop,querySelector:get,querySelectorAll:()=>[]},
 localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},requestAnimationFrame:noop,cancelAnimationFrame:noop,
 matchMedia:q=>({matches:(q.includes("portrait")&&height>width)||q.includes("pointer: coarse")&&!!process.env.TOUCH,addEventListener:noop}),addEventListener:listen,removeEventListener:noop,
 getComputedStyle:()=>({getPropertyValue:()=>''}),ResizeObserver:class{observe(){}},screen:{width,height}});
class Renderer{
 shadowMap={};info={reset:noop,render:{calls:0,triangles:0},memory:{}};
 getRenderTarget(){return null} setRenderTarget(){} getActiveCubeFace(){return 0} getActiveMipmapLevel(){return 0} getClearColor(c){return c} getClearAlpha(){return 1} clear(){} getDrawingBufferSize(v){return v.set(width,height)}
 getPixelRatio(){return 1} setDrawingBufferSize(){} setClearColor(){}
 render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld()}
 getContext(){return {isContextLost:()=>false}}
}
const file=fs.readdirSync('dist').find(f=>f.includes(process.argv[2]||'P03-C02')&&f.endsWith('.html'));
const html=read('dist/'+file),src=html.slice(html.indexOf("(()=>{'use strict';"),html.lastIndexOf('scheduleFrame();\n})();'));
const evidence='evidence/P-VIS-03-P03-C02/';
const hook=read(evidence+'lab.js')+'\n'+process.argv.slice(3).map(p=>p.endsWith('drill.js')?'{'+read(p)+';events=[];}':read(p)).join('\n');
const meta=JSON.parse(html.match(/const BENCHMARK_BUILD=(.*?);/)[1]);
const fn=new Function('THREE','BENCHMARK_BUILD','ink','fs','handlers',src+'\n'+hook+'\n})();');
fn({...three,WebGLRenderer:Renderer},meta,ink,fs,handlers);
