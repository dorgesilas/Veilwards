// Evidence-only orthographic CPU raster. Consume submitted scene buffers,
// indexed and instanced meshes, camera and FX strokes. No shadow or post passes.
function softwareView(ss=1){
 const w=800*ss,h=600*ss,depth=new Float32Array(w*h),rgb=new Uint8ClampedArray(w*h*3);
 const view=new THREE.Matrix4(),matrix=new THREE.Matrix4(),local=new THREE.Matrix4();
 const tint=new THREE.Color(),color=new THREE.Color(),pos=new THREE.Vector3();
 const verts=new Float32Array(6*3);
 function triangle(){
  const x=verts[0],y=verts[1],ax=verts[6]-x,ay=verts[7]-y,bx=verts[12]-x,by=verts[13]-y;
  const det=ax*by-ay*bx;
  if(Math.abs(det)<.00001)return;
  const left=Math.max(0,Math.ceil(Math.min(x,x+ax,x+bx))),right=Math.min(w-1,Math.floor(Math.max(x,x+ax,x+bx)));
  const top=Math.max(0,Math.ceil(Math.min(y,y+ay,y+by))),bottom=Math.min(h-1,Math.floor(Math.max(y,y+ay,y+by)));
  for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){
   const u=((c-x)*by-(r-y)*bx)/det,v=((r-y)*ax-(c-x)*ay)/det;
   if(u<0||v<0||u+v>1)continue;
   const i=r*w+c,b=1-u-v,z=verts[2]*b+verts[8]*u+verts[14]*v;
   if(z>=depth[i])continue;
   depth[i]=z;
   for(let k=0;k<3;k++)rgb[3*i+k]=b*verts[k+3]+u*verts[k+9]+v*verts[k+15];
  }
 }
 function strokes(){
  for(const [alpha,size,paths,css] of ink){
   if(typeof css!=='string'||!css.startsWith('#'))continue;
   color.set(css).convertLinearToSRGB();
   for(const p of paths)for(let j=2;j<p.length;j+=2){
    const x=p[j-2]*ss,y=p[j-1]*ss,dx=p[j]*ss-x,dy=p[j+1]*ss-y,d=dx*dx+dy*dy;
    if(!d)continue;
    const r=size*ss/2+.5;
    for(let yy=Math.floor(Math.min(y,y+dy)-r);yy<=Math.max(y,y+dy)+r;yy++)
     for(let xx=Math.floor(Math.min(x,x+dx)-r);xx<=Math.max(x,x+dx)+r;xx++){
      if(xx<0||yy<0||xx>=w||yy>=h)continue;
      const u=clamp(((xx-x)*dx+(yy-y)*dy)/d,0,1);
      const a=alpha*clamp(r-Math.hypot(xx-x-dx*u,yy-y-dy*u),0,1),i=3*(yy*w+xx);
      rgb[i]+=a*(255*color.r-rgb[i]);rgb[i+1]+=a*(255*color.g-rgb[i+1]);rgb[i+2]+=a*(255*color.b-rgb[i+2]);
     }
   }
  }
 }
 return ()=>{
  ink.length=0;render();depth.fill(Infinity);
  for(let i=0;i<rgb.length;i+=3){rgb[i]=39;rgb[i+1]=56;rgb[i+2]=71}
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  let calls=0,tris=0;
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.material.visible||o.material.isShadowMaterial||o.material.isShaderMaterial)return;
   const mat=o.material,g=o.geometry,n=o.isInstancedMesh?o.count:1;
   if(!n)return;
   const {position, color:paint}=g.attributes,total=g.index?.count??position.count;
   calls++;tris+=total*n/3;
   for(let i=0;i<n;i++){
    if(o.isInstancedMesh)o.getMatrixAt(i,local);else local.identity();
    matrix.multiplyMatrices(view,o.matrixWorld).multiply(local);
    if(o.instanceColor)o.getColorAt(i,tint);else tint.set(0xffffff);
    if(mat.color)tint.multiply(mat.color);
    if(mat.map?.image?.ctx?.baseColor)tint.set(mat.map.image.ctx.baseColor);
    for(let j=0;j<total;j++){
     const a=g.index?g.index.getX(j):j,b=(j%3)*6;
     pos.fromBufferAttribute(position,a).applyMatrix4(matrix);
     verts[b]=(pos.x+1)*w/2;verts[b+1]=(1-pos.y)*h/2;verts[b+2]=pos.z;
     color.copy(tint);
     if(paint&&mat.vertexColors){color.r*=paint.getX(a);color.g*=paint.getY(a);color.b*=paint.getZ(a)}
     color.convertLinearToSRGB();
     verts[b+3]=255*color.r;verts[b+4]=255*color.g;verts[b+5]=255*color.b;
     if(b===12)triangle();
    }
   }
  });
  strokes();
  return {rgb,calls,tris};
 };
}
