// Inserted only into the offline review page. Capture one ordinary Soldier before batching.
// Orthographic depth buffer, independent of browser antialiasing, terrain and shadows.
module.exports=function measure(choice,scale,type,motion=0,phase=0,swing=0){
 selectInfantryModel(choice);figurineScale=scale;
 beginInfantry();startDraw(true,true);
 const side=900,res=600,px=720/CAMERA_DEFAULT_SPAN/res;
 const depth=new Float32Array(side*side).fill(-Infinity),mask=new Uint8Array(depth.length);
 const yaw=Math.atan2(16,20),el=Math.atan2(CAMERA_HEIGHT,CAMERA_RADIUS);
 const c=Math.cos(yaw),s=Math.sin(yaw),cos=Math.cos(el),sin=Math.sin(el);
 let minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity,weaponBottom=Infinity;
 const equipment=[];
 let weaponTriangles=0,bodyTriangles=0;
 function count(){
  const area=[0,0,0,0,0],box=[side,0,side,0];
  for(let i=0;i<mask.length;i++)if(mask[i]){
   const x=i%side,y=Math.floor(i/side);
   box[0]=Math.min(box[0],x);box[1]=Math.max(box[1],x);
   box[2]=Math.min(box[2],y);box[3]=Math.max(box[3],y);
   area[mask[i]]+=px*px;
  }
  return {width:(box[1]-box[0]+1)*px,height:(box[3]-box[2]+1)*px,
   area:area.reduce((a,b)=>a+b),uniform:area[2],head:area[3],equipment:area[4]};
 }
 function triangle([x,y,z],[bx,by,bz],[cx,cy,cz],role){
  const u=bx-x,v=by-y,w=cx-x,h=cy-y,det=u*h-v*w;
  if(Math.abs(det)<1e-8)return;
  const right=Math.max(x,bx,cx),top=Math.max(y,by,cy);
  for(let j=Math.ceil(Math.min(y,by,cy));j<=top;j++)for(let i=Math.ceil(Math.min(x,bx,cx));i<=right;i++){
   const a=((i-x)*h-(j-y)*w)/det,b=((j-y)*u-(i-x)*v)/det,k=i+j*side;
   if(a>=0&&b>=0&&a+b<=1){
    const d=z+(bz-z)*a+(cz-z)*b;
    if(d>depth[k]){depth[k]=d;mask[k]=role;}
   }
  }
 }
 window.collect=(geometry,matrix,group)=>{
  const {position,region}=geometry.attributes,indices=geometry.index?.array;
  const n=indices?.length??position.count,gear=group==='weapons';
  if(gear)weaponTriangles+=n/3;else bodyTriangles+=n/3;
  const points=Array.from({length:position.count},(_,i)=>{
   const {x,y,z}=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix);
   if(gear)weaponBottom=Math.min(y,weaponBottom);
   else{minY=Math.min(y,minY);maxY=Math.max(y,maxY);minX=Math.min(x,minX);maxX=Math.max(x,maxX);}
   const t=x*s+z*c;
   const a=side/2+res*(x*c-z*s),b=side/2+res*(y*cos-t*sin-.3);
   if(a<0||b<0||a>=side||b>=side)throw Error('Projection out of bounds');
   return [a,b,y*sin+t*cos];
  });
  for(let i=0;i<n;i+=3){
   const first=indices?.[i]??i,r=region?.getX(first);
   const role=gear?4:group==='uniform'||(r>=1&&r<=3)?2:group==='head'||group==='helmet'||r===4||r>=7?3:1;
   const face=[points[first],points[indices?.[i+1]??i+1],points[indices?.[i+2]??i+2],role];
   if(gear)equipment.push(face);else triangle(...face);
  }
 };
 soldier(0,0,0,colors[type],0,false,type,0,motion,false,1,0,false,null,0,phase,null,null,'regiment',false,null,0,0,swing?{swing}:null,true);
 window.collect=null;
 // The procedural grip mitt is submitted after the handle. Include it in body coverage.
 const body=count();
 for(const face of equipment)triangle(...face);
 return {body,inclusive:count(),worldHeight:maxY-minY,worldWidth:maxX-minX,weaponBottom,bodyTriangles,weaponTriangles};
};
