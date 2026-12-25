const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const file='dist/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html';
const src=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=src.slice(src.indexOf('function probe(){'),src.indexOf('async function run(){'));
function fixture(){
 window.snap=(name,span=2.5,yaw=.5,n=0,dx=0,dz=-.42)=>{
  lab.advance(n);updateMounted();
  lab.camera(9+mounted.x+dx+dz*Math.sin(yaw),7+mounted.z+dz*Math.cos(yaw),span,yaw);
  return lab.sample(true,0,true);
 };
 window.nativeLine=()=>{infantryLineup('mira');mountedStart();mounted.x=4;mounted.z=2.3;};
 window.ride={act:rideAction,start:mountedStart,stop:mountedStop,get f(){return mounted},count:mountedRoster};
 mountedStart();
}
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({offline:true,viewport:{width:1250,height:640}});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,900));errors.push(m.text())}});
 let html=fs.readFileSync(process.argv[3]? '../fix/base.html':file,'utf8').replace('scheduleFrame();\n})();',()=>probe+';probe();('+fixture.toString()+')();\n})();');
 if(process.argv[2]==='bright')html=html.replace("'#3d5a70','#46647a'","'#e6d8a2','#d8cf95'");
 await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://localhost:3000/',{timeout:180000});
 await p.waitForFunction(()=>!!window.ride,null,{timeout:60000});
 async function shot(...args){
  const r=await p.evaluate(a=>snap(...a),args);
  fs.writeFileSync('../fix/views/'+(process.argv[3]?'before-':'after-')+args[0]+'.png',Buffer.from(r.image,'base64'));delete r.image;
  console.log(args[0],r.calls,r.triangles,r.seconds);
 }
 const act=k=>p.evaluate(k=>ride.act(k),k);
 if(process.argv[2]==='bright'){await shot('sun',2.2,-.54);await act('backup');await shot('sun-backup',2.6,.67);return}
 await shot('tactical',8,0,1,0,-1.4);
 await act('scale');await shot('scale',3.2,0,1,0,.14);await act('scale');
 await shot('pair',2.32,.55,1);await shot('front',2.1,0);
 await act('one');await shot('side',1.55,1.57,2);await shot('rear',1.75,2.7);
 await act('n2');await shot('two',1.68,.6,45);
 await act('n1');await shot('one',1.41,.95,45);
 await act('attack');await shot('windup',1.4,-1.24,7);await shot('cut',1.4,-1.24,11);await shot('recover',1.4,-1.24,16);
 await act('n3');await shot('restore',2,.4,50);await act('reset');await act('backup');await shot('both',2.55,2.58,1);
 await act('one');await shot('backup',1.68,-.76,1);
 await act('n2');await shot('duo',1.8,1,44);
 await act('n1');await shot('archer',1.22,.62,36);
 await act('attack');await shot('draw',1.35,1.21,10);await shot('loose',1.35,1.21,3);
 await act('reset');await act('slow');await act('march');await shot('walk',2.3,1.08,48);
 await act('slow');await shot('trot',2.4,1.24,31);
 await act('reverse');await shot('turn',2.53,.1,14);
 await act('ramp');await shot('grade',3.4,1.16,49,0,-.65);
 await act('reset');await act('tint');await shot('tint',2.4,.53,1);
 await p.evaluate(()=>nativeLine());await shot('roster',10.8,0,1,-4.5,-2.3);await shot('knights',6.2,.08,1,1,-1.9);
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
