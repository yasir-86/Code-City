canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button>1)return;
 e.preventDefault();canvas.focus();hideMenus();canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,X:e.clientX,Y:e.clientY,moved:false,pan:e.shiftKey||e.button===1}
};
canvas.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(!drag){
   canvas.style.cursor=camera.mode==='room'&&isDeskTarget(e)?'pointer':'';
   return
 }
 const dx=e.clientX-drag.X,dy=e.clientY-drag.Y;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
 if(drag.moved){
   if(inTour())turnCamera(-dx*.005,-dy*.003);
   else if(drag.pan){
     const v=camera.mode==='street'?.008:extent/camera.zoom/height;
     pan(-dx*v,-dy*v*1.4)
   }else{camera.yaw-=dx*.007;camera.pitch=clamp(camera.pitch-dy*.004,camera.mode==='street'?-1.38:.075,camera.mode==='street'?.5:1.57)}
   drag.X=e.clientX;drag.Y=e.clientY;invalidate()
 }
};
canvas.onpointerup=e=>{
 if(!e.isPrimary)return;
 if(!drag){
   canvas.style.cursor=camera.mode==='room'&&isDeskTarget(e)?'pointer':'';
   return
 }
 if(!drag.moved&&!drag.pan){const r=canvas.getBoundingClientRect();pickAt(e.clientX-r.left,e.clientY-r.top)}
 drag=null;invalidate()
};
canvas.onpointercancel=()=>drag=null;
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  zoom(Math.exp(-clamp(event.deltaY, -140, 140) * .0016));
  invalidate();
}, {passive:false});
canvas.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase(),v=camera.mode==='street'?.28:extent*.039/camera.zoom;
 if(handleTourKey(k))return e.preventDefault();
 if(!['arrowleft','arrowright','arrowup','arrowdown','w','s','a','d','0','+','=','-','enter'].includes(k))return;
 e.preventDefault();
 if(k==='0')reset();
 else if(k==='enter')openSelectedLine();
 else if(['+','=','-'].includes(k))zoom(k==='-'?.85:1.18);
 else if(k.length===1)pan(k==='d'?v:k==='a'?-v:0,k==='s'?v:k==='w'?-v:0);
 else{
   if(k==='arrowleft')camera.yaw+=.13;if(k==='arrowright')camera.yaw-=.13;
   if(k==='arrowup'||k==='arrowdown')camera.pitch=clamp(camera.pitch+(k==='arrowup'?.07:-.07),camera.mode==='street'?-1.38:.075,camera.mode==='street'?.5:1.57)
 }
 invalidate()
};
$('minimap').onclick=e=>{
 const m=e.currentTarget,r=m.getBoundingClientRect();
 const x=cx+((e.clientX-r.left)/r.width-.5)*m.width/factor,z=cz+((e.clientY-r.top)/r.height-.5)*m.height/factor;
 const b=city.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a,city[0]);
 if(b){selectRoom(b,0);if(!inTour())focusTower(camera.mode==='street',b);invalidate()}
};
