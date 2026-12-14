'use strict';
const $=id=>document.getElementById(id), canvas=$('city'), gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=s=>{let n=2166136261;for(const ch of s)n=Math.imul(n^ch.codePointAt(0),16777619);return n>>>0};
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
let city=[], blocks=[],plots=new Map(), extent=12,cx=0,cz=0,width,height,dirty=true;
const camera={mode:'skyline',yaw:.52,pitch:.43,x:0,z:0,y:2.7,zoom:1};
let eye,right,up,forward,focal;
function updateCamera(){
 if(camera.mode==='room')locateRoom();
 if(camera.mode==='ride')locateRide();
 const {yaw,pitch,x,y,z,zoom,mode}=camera;
 const s=Math.sin(yaw),c=Math.cos(yaw),u=Math.sin(pitch),v=Math.cos(pitch);
 right=[c,0,-s];forward=[-s*v,-u,-c*v];up=[-s*u,v,-c*u];
 const first=['street','room','ride'].includes(mode);
 focal=mode==='room'?Math.min(1.13,width/height*.89)*zoom:first?1.24*zoom:2.25;
 // The monitor is 1.30 units wide and 1.154 units from the eye.
 if(mode==='room'&&deskWidth)focal=2*deskWidth*monitor.depth/(height*monitor.width);
 const dist=first?0:extent*Math.max(1.07,1.44*height/width)/zoom;
 eye=[x-forward[0]*dist,y-forward[1]*dist,z-forward[2]*dist];
}
function project(x,y,z){
 const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2],dot=v=>dx*v[0]+dy*v[1]+dz*v[2];
 const depth=dot(forward),s=height*.5*focal/depth;
 return [width*.5+s*dot(right),height*.5-s*dot(up),depth];
}
function reset(mode='skyline'){
 Object.assign(camera,{mode,x:cx,z:cz,y:mode==='map'?0:Math.min(4.7,Math.max(1.65,Math.max(...city.map(b=>b.h))*.54)),yaw:mode==='map'?0:.43,pitch:mode==='map'?1.57:.26,zoom:mode==='map'?1.03:1.04});
 syncCameraControls();
}
function focusTower(street=false,b=selectedBuilding()){
 if(!b)return;
 if(street){
   const side=b.z>b.block.z?1:-1,dir=b.x>b.block.x?1:-1;
   Object.assign(camera,{mode:'street',x:b.x-dir*4.2,z:b.block.z+side*5.34,y:.38,pitch:-.31,yaw:Math.atan2(-dir*4.2,side*2.28),zoom:1});
 }else{
   const full=b.h+crownHeight(b),distance=full*1.72+3.4;
   Object.assign(camera,{mode:'skyline',x:b.x,z:b.z,y:full*.56,yaw:(b.z>b.block.z?0:Math.PI)+.31,
      pitch:isShop(b.kind)?.245:.33,zoom:clamp(extent*Math.max(1.07,1.44*height/width)/distance,.36,extent/3)});
 }
 syncCameraControls();
}
function syncCameraControls(){
 syncTour();
 for(const id of ['skyline','street','map','room','ride'])$(id).setAttribute('aria-pressed',camera.mode===id);
 dirty=true;
}
function pan(dx,dz){
 if(inTour()){turnCamera(-dx*.23,dz*.1);return}
 const s=Math.sin(camera.yaw),c=Math.cos(camera.yaw);
 camera.x=clamp(camera.x+dx*c+dz*s,cx-extent*.62,cx+extent*.62);
 camera.z=clamp(camera.z-dx*s+dz*c,cz-extent*.62,cz+extent*.62);
 invalidate();
}
function zoom(f){camera.zoom=clamp(camera.zoom*f,inTour()?.78:.52,inTour()?1.46:camera.mode==='street'?2.5:extent/2);if(inTour())syncTour();dirty=true}
