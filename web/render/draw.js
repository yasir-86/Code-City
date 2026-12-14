function draw(time,hit=false){
 if(!gl||!world)return;
 updateCamera();
 const sel=selectedBuilding();
 gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 function use(p){
   gl.useProgram(p);const u=uniforms.get(p);
   gl.uniform3fv(u('R'),right);gl.uniform3fv(u('U'),up);gl.uniform3fv(u('F'),forward);gl.uniform2f(u('scale'),focal*height/renderWidth,focal);
   gl.uniform1f(u('shift'),width/renderWidth-1);
   return u
 }
 let u=use(world);climateUniforms(u,true);
 gl.uniform1i(u('architecture'),choices.architecture.indexOf(display.architecture));
 gl.uniform1f(u('occupancy'),display.windows==='Sparse'?-.23:display.windows==='Busy'?.24:0);
 gl.uniform1f(u('traffic'),display.traffic && camera.mode!=='ride' ? 1 : 0);
 const running = program && plots.get(program.path);
 const pulse = display.runAnimation && motionEnabled() ? Math.max(0, (flashEnd-performance.now())/Number(display.runSpeed)) : 0;
 gl.uniform1i(u('runID'),running && (pulse || (display.runLight && (program.active || program.showResult))) ? running.id : -1);
 gl.uniform2f(u('runLight'),pulse,program?.failed ? 1 : 0);
 gl.uniform1f(u('centerDepth'),Math.hypot(eye[0]-camera.x,eye[2]-camera.z));
 const inside=camera.mode==='room'&&sel;
 gl.uniform1i(u('excludeID'),inside?sel.id:-1);
 gl.uniform1i(u('interior'),0);
 gl.uniform3fv(u('eye'),eye);gl.uniform1f(u('time'),time);gl.uniform1i(u('hit'),+hit);
 gl.uniform1f(u('farFog'),inTour()||camera.mode==='street'?39:Math.max(36,extent*2.25/camera.zoom));
 gl.uniform1i(u('selected'),sel?.id||-1);gl.uniform1i(u('room'),sel?roomIndex(sel,index):-1);
 // When focused on a file, omit only the lots between it and the lens.
 // Use the same draw ranges in the picking pass so hidden facades never consume clicks.
 let startAt=0;
 if(sel&&camera.mode==='skyline'&&camera.x===sel.x&&camera.z===sel.z){
   const dx=eye[0]-sel.x,dz=eye[2]-sel.z,len=Math.hypot(dx,dz);
   if(len>1)for(const o of blockers){
     const x=o.x-sel.x,z=o.z-sel.z,along=(dx*x+dz*z)/len;
     if(along<1.8||along>len+1.8||Math.abs(x*dz-z*dx)/len>2.2)continue;
     if((o.lot?o.lot.h+crownHeight(o.lot):o.height)<eye[1]*along/len-.65)continue;
     if(o.start>startAt)gl.drawArrays(gl.TRIANGLES,startAt,o.start-startAt);
     startAt=o.end
   }
 }
 if(total>startAt)gl.drawArrays(gl.TRIANGLES,startAt,total-startAt);
 for(const {g,start,count} of ranges){
   const [x,y,z]=project(g.x,0,g.z),p=height*focal*4/Math.max(z,1);
   if(Math.hypot(eye[0]-g.x,eye[2]-g.z)<9 || z>-7&&z<(display.streets==="Near"?26:65)&&x>-p&&y>-p&&x<renderWidth+p&&y<height+p)gl.drawArrays(gl.TRIANGLES,start,count)
 }
 if(camera.mode==='ride' && sel && rideLanes){
   const {x,z}=sel.block;
   const lanes=(dx,dz,rotation)=>{
     gl.uniform3f(u('laneOrigin'),dx,dz,rotation);
     gl.drawArrays(gl.TRIANGLES,rideLanes.start,rideLanes.count)
   };
   // Each block already supplies the road on its south edge.
   if(!blocks.some(g=>g.x===x && g.z===z-9))lanes(x,z-4.5,0);
   lanes(x-6,z,1);lanes(x+6,z,3);
   gl.uniform3f(u('laneOrigin'),0,0,0)
 }
 if(!inside)hideLaptop();
 if(inside){
   // Build just the visible room. Camera and weather frames reuse its mesh.
   const key=[display.architecture,sel.kind,sel.seed,sel.block.color,index].join('/');
   if(interiorKey!==key){updateMeshes('inside');interiorKey=key}
   updateRoomArt();
   // Idle weather frames change neither the panel text nor its projection.
   if (dirty && !hit) refreshLaptop();
   gl.clear(gl.DEPTH_BUFFER_BIT);
   bindMesh(roomBuffer);
   gl.uniform1i(u('interior'),1);
   gl.uniform2f(u('deskOffset'),-monitor.centerX, deskWidth ? -monitor.centerY : 0);
   gl.uniform3fv(u('roomR'),[Math.cos(baseYaw),0,-Math.sin(baseYaw)]);
   gl.uniform3fv(u('roomF'),[-Math.sin(baseYaw),0,-Math.cos(baseYaw)]);
   gl.drawArrays(gl.TRIANGLES,0,roomCount);
   bindMesh(buffer)
 }
 if(hit)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
 gl.activeTexture(gl.TEXTURE0);
 const glow=({Normal:.85,Off:0,Soft:.4,Bright:1.32})[display.bloom]*(display.architecture==='Pixel'?.52:1);
 // Without bloom, sample the base image directly and skip the mip chain.
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,glow?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 if(glow)gl.generateMipmap(gl.TEXTURE_2D);
 u=use(post);gl.uniform1f(u('glow'),glow);climateUniforms(u,false);gl.uniform2f(u('px'),1/canvas.width,1/canvas.height);
 presentSky(time)
}
// The completed scene texture (including its glow mip chain) stays valid
// between city updates. Only the precipitation clock changes on those frames.
function presentSky(time){
 gl.useProgram(post);
 gl.uniform1f(uniforms.get(post)('clock'),time);
 gl.drawArrays(gl.TRIANGLES,0,3)

}
function pickAt(x,y){
 if(!gl||!world)return;
 const p=new Uint8Array(4);
 draw(lastTime,true);
 gl.readPixels(Math.floor(x*canvas.width/renderWidth),canvas.height-1-Math.floor(y*canvas.height/height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
 dirty=true;
 if(camera.mode==='room'){
   if(p[0]===255&&p[1]===255)openLaptopLine(p[2]/255);
   else if(p[0]===254&&p[1]===255&&display.architecture==='Pixel')openArcade();
   return
 }
 const b=city[p[0]+p[1]*256-1];
 if(b)selectRoom(b,b.floors?.[p[2]]??p[2]);
}
function drawMap(){
 const m=$('minimap'),c=m.getContext('2d'),w=m.width,h=m.height;
 c.clearRect(0,0,w,h);factor=(Math.min(w,h)-14)/extent;
 c.save();c.translate(w/2,h/2);c.scale(factor,factor);c.translate(-cx,-cz);
 for(const g of blocks){
   c.fillStyle=g.color+'28';c.fillRect(g.x-5.16,g.z-3.68,10.32,7.36);
 }
 const active=selectedBuilding();
 for(const b of city){
   c.fillStyle=b.f.level==='error'?'#ff5461':b.f.level==='warning'?'#ffbd49':b.block.color;
   c.fillRect(b.x-1.12,b.z-1.12,2.24,2.24);
   if(b===active){c.strokeStyle='white';c.lineWidth=3/factor;c.strokeRect(b.x-1.52,b.z-1.52,3.04,3.04)}
 }
 c.translate(camera.x,camera.z);c.rotate(-camera.yaw);
 c.strokeStyle='white';c.lineWidth=2/factor;c.beginPath();c.moveTo(-9/factor,-9/factor);c.lineTo(0,2/factor);c.lineTo(9/factor,-9/factor);c.stroke();c.restore()
}
