function buildLandmark(b,kit){
 const {box,quad,sign,metal,roof,black,ice,warm,pink,scaleColor}=kit;
 const {x,z,h,id,kind,count}=b,side=b.slot<3?-1:1;
 const neon=rgb(b.block.color),mint=[.18,1,.69],gold=[1,.67,.12],violet=[.78,.29,1],rose=[1,.21,.6];
 const accent=[gold,rose,[1,.29,.17],gold,mint,mint,warm,rose,mint,pink,ice,neon,rose,mint,gold][kind];
 const y=.11,top=y+h;
 // Local +Z faces the nearest avenue. Each wall has normalized floor coordinates.
 function block(u,v,w,d,a,t,c){box(x+u*side,z+v*side,w,d,a,t,c,id)}
 function label(u,v,a,w,t,c,s){sign(x+side*u,z+side*v,a,w*side,t,c,s,id)}
 function localPoint(u,v,a){return [x+side*u,a,z+side*v]}
 function beam(p,q,r,c){
   const delta=q.map((v,i)=>v-p[i]);
   const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
   const unit=v=>scaleColor(v,r/Math.max(.001,Math.hypot(...v)));
   const u=unit(cross(delta,Math.abs(delta[1])<.01?[0,1,0]:[1,0,0])),v=unit(cross(delta,u));
   const ring=P=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>P.map((e,i)=>e+a*u[i]+b*v[i]));
   const A=ring(p),B=ring(q);
   for(let j=0;j<4;j++){const k=(j+1)%4;quad(A[j],A[k],B[k],B[j],c,0,id)}
 }
 function circle(u,v,a,r,c,depth=.026,tilt=0){
   let prev;
   for(let i=0;i<=24;i++){
    const t=i*Math.PI/12,p=localPoint(u+r*Math.cos(t),v+r*Math.sin(t)*Math.sin(tilt),a+r*Math.sin(t)*Math.cos(tilt));
    if(prev)beam(prev,p,depth,c);prev=p
   }
 }
 function footprint(u,v,w,d,a,sides=4,angle=0){
   return Array.from({length:sides},(_,i)=>{
     const t=(i+.5)*Math.PI*2/sides+angle,k=sides===4?Math.SQRT2:1;
     return localPoint(u+w*k*Math.cos(t),v+d*k*Math.sin(t),a)
   })
 }
 function connectWalls(A,B,ink=neon,windows=true){
  for(let i=0;i<A.length;i++){
   const j=(i+1)%A.length;
   const len=Math.max(2,Math.round(Math.hypot(A[i][0]-A[j][0],A[i][2]-A[j][2])*5.6));
   quad(A[i],A[j],B[j],B[i],scaleColor(ink,.81+.17*Math.cos(i*6.28/A.length)),windows?1:0,id,b.seed%61+i%4,count,len,(A[i][1]-y)/h,(B[i][1]-y)/h);
   if(i>0&&i<A.length-1)quad(B[0],B[i],B[j],B[j],windows?roof:ink,0,id)
  }
 }
 function shell(u,v,w,d,a,t,c=neon,n=4){
   connectWalls(footprint(u,v,w,d,a,n),footprint(u,v,w,d,a+t,n),c)
 }
 function rim(a,w,d,c,n=4){
   connectWalls(footprint(0,0,w,d,a,n),footprint(0,0,w,d,a+.055,n),c,false)
 }
 // Every wall uses the same floor coordinates, including stepped setbacks.
 // Mesh sizes depend only on style, landmark and lot, never on edited height.
 const shop=isShop(kind),variant=b.seed%4;
 const pixel=display.architecture==='Pixel',deco=display.architecture==='Art Deco';
 const vent=kind===0?-.74:shop?-.28:0;
 function badge(u,v,a,w,color){
   // Pixel signs face the viewer. The vertex shader expands their centerline.
   const p=(i,j)=>localPoint(u+(pixel?0:i),v,a+j);
   quad(p(-w/2,0),p(w/2,0),p(w/2,w),p(-w/2,w),color,12,id,kind,pixel?w:0)
 }
 // Styles share local coordinates and the GPU picking ID. Shops add
 // their street props after the architecture-specific shell and crown.
 const original = !pixel && !deco;
 const context = {
   quad, sign, metal, roof, black, ice, warm, pink,
   scaleColor, b, x, h, id, kind, side,
   neon, mint, gold, violet, rose, accent, y, top, block,
   label, localPoint, beam, circle, footprint, connectWalls, shell, rim, shop,
   variant, pixel, vent, badge, original
 };
 if (pixel) buildPixel(context);
 else if (deco) buildDeco(context);
 if (shop) buildShops(context);
 else if (original) buildTowers(context);
}
