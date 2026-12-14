'use strict';
let baseYaw=0,lookX=0,lookY=0,rideDistance=0,ridePaused=false;
const inTour=()=>camera.mode==='room'||camera.mode==='ride';
const rideIsMoving=()=>camera.mode==='ride'&&motionEnabled()&&!ridePaused;
function refreshBuildingFilter(fresh){
 const menu=$('typeFilter'),prev=menu.value;
 menu.replaceChildren(new Option('All building types',''));
 const counts = new Uint32Array(designs.length);
 for (const building of city) counts[building.kind]++;
 designs.forEach((name,i)=>{
   const n=counts[i];
   if(n)menu.append(new Option(name+'  ·  '+n,i,false,!fresh&&prev===String(i)))
 })
}
function initTours(){
 $('room').onclick=()=>startTour('room');
 $('ride').onclick=()=>startTour('ride');
 $('leave').onclick=()=>{reset();canvas.focus();invalidate()};
 $('before').onclick=()=>stepTour(-1);
 $('after').onclick=()=>stepTour(1);
 $('tourPause').onclick=()=>{
   if(camera.mode==='room'){
     const out=lookX===0&&lookY===0&&camera.zoom===1;
     lookX=out?-.95:0;lookY=out?-.07:0;camera.zoom=out?1.22:1
   }
   else if(motionEnabled())ridePaused=!ridePaused;
   syncTour();canvas.focus();invalidate()
 }
}
function startTour(mode){
 const b=selectedBuilding();
 if(!b||!world){notice('Select a mapped building first.');return}
 hideMenus();
 if(wideLayout()&&innerWidth<=980)setWide(false);
 camera.mode=mode;camera.zoom=1;lookX=lookY=0;
 if(mode==='ride'){
   ridePaused=false;
   rideDistance=b.slot<3?4+(b.x-b.block.x):24-(b.x-b.block.x)
 }
 syncCameraControls();canvas.focus();invalidate()
}
function syncTour(){
 const b=selectedBuilding(),mode=camera.mode,room=mode==='room';
 $('viewport').dataset.mode=mode;
 $('tour').hidden=!inTour()||!b;
 if(!inTour()||!b)return;
 const r=b.f.rooms[index];
 const text=room?(index===0?'Module':r.name)+'  ·  L'+r.line+'–'+r.end:b.block.name+'  ·  '+designs[b.kind];
 $('tourLabel').textContent=text;$('tourLabel').title=text;
 $('tourPause').textContent=room?(lookX===0&&lookY===0&&camera.zoom===1?'Window':'Desk'):!motionEnabled()?'Static':ridePaused?'Play':'Pause';
 $('tourPause').disabled=!room&&!motionEnabled();
 for(const [id,prefix] of [['before','Previous'],['after','Next']]){
  const label=prefix+(room?' room':' street corner');
  $(id).title=label;$(id).setAttribute('aria-label',label);
  $(id).disabled=room&&b.f.rooms.length<2
 }
}
function stepTour(dir){
 const b=selectedBuilding();if(!b)return;
 if(camera.mode==='room'){
   const n=b.f.rooms.length;
   selectRoom(b,(index+n+dir)%n);
 }else{
   rideDistance+=dir*(34+Math.PI*2)/4;lookX=lookY=0;
 }
 canvas.focus();invalidate()
}
function turnCamera(dx,dy){
 lookX=clamp(lookX+dx,-1.04,1.04);
 lookY=clamp(lookY+dy,-.55,.49);syncTour();invalidate()
}
function handleTourKey(k){
 if(k==='i'||k==='r'){startTour(k==='i'?'room':'ride');return true}
 if(!inTour())return false;
 const ride=camera.mode==='ride';
 if(!ride&&k==='g'&&display.architecture==='Pixel'){openArcade();return true}
 if(k==='['||k===']'){stepTour(k==='['?-1:1);return true}
 if(k===' '&&ride){$('tourPause').click();return true}
 if(k==='pageup'||k==='pagedown'){
   if(!ride){
     const r=selectedBuilding().f.rooms[index];
     const step=Math.max(1,screenEnd-screenStart);
     const target=clamp(line+(k==='pageup'?-step:step),r.line,r.end);
     if(target!==line)selectRoom(selectedBuilding(),index,target)
   }
   return true
 }
 if(ride&&(k==='w'||k==='s')){
   rideDistance+=k==='w'?.55:-.55;invalidate();return true
 }
 const rotation={arrowleft:[.12,0],arrowright:[-.12,0],arrowup:[0,-.08],arrowdown:[0,.08],a:[.12,0],d:[-.12,0],w:[0,-.08],s:[0,.08]}[k];
 if(rotation){turnCamera(...rotation);return true}
 return false
}
function locateRoom(){
 const b=selectedBuilding();if(!b)return;
 const side=b.slot<3?-1:1,slot=Math.max(0,roomIndex(b,index));
 baseYaw=(side>0?Math.PI:0)+.58;
 Object.assign(camera,{x:b.x,z:b.z+side*(isShop(b.kind)?.37:.72),
  y:.11+(slot+.56)*b.h/b.count,yaw:deskWidth?baseYaw:baseYaw+lookX,pitch:deskWidth?0:lookY-.049})
}
// Four straight road segments joined by constant-radius bends around the block.
function locateRide(){
 const b=selectedBuilding();if(!b)return;
 const r=1,arc=r*Math.PI/2,perimeter=34+arc*4;
 let s=(rideDistance%perimeter+perimeter)%perimeter;
 let x=-5,z=-4.5,a=0;
 for(const len of [10,7,10,7]){
   const l=Math.min(len,s);
   x+=l*Math.cos(a);z+=l*Math.sin(a);s-=l;
   if(s<=0)break;
   const phi=Math.min(s,arc)/r;
   x+=r*(Math.sin(a+phi)-Math.sin(a));z+=r*(Math.cos(a)-Math.cos(a+phi));
   a+=phi;s-=phi*r;if(s<=0)break
 }
 camera.x=b.block.x+x;camera.z=b.block.z+z;
 camera.y=.235;camera.pitch=-.085+lookY;
 // The view basis uses clockwise azimuth measured from the negative Z axis.
 camera.yaw=-Math.PI/2-a-.12+lookX
}
