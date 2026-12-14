let rideLanes;
const uniforms = new WeakMap();

let blockers=[],world,post,buffer,framebuffer,depth,scene,lights,atlas,total,ranges=[],factor=1;
function linkProgram(v,f){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(p,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 // Uniform locations belong to one linked program. Rebuild the lookup
 // when WebGL restores a context, never on each animation frame.
 const locations = new Map();
 for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
   const name = gl.getActiveUniform(p, i).name;
   locations.set(name, gl.getUniformLocation(p, name));
 }
 uniforms.set(p, name => locations.get(name) ?? null);
 return p;
}
function createTexture(i,filter){
 gl.activeTexture(gl.TEXTURE0+i);
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR);
 return t;
}
let roomBuffer,roomCount,interiorKey;
function bindMesh(mesh){
 gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
 let offset=0;
 [3,2,3,4].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,offset);offset+=n*4})
}
function initRenderer(){
 world=linkProgram(vert,frag);post=linkProgram(screen,finish);
 gl.useProgram(world);
 buffer=gl.createBuffer();bindMesh(buffer);
 roomBuffer=gl.createBuffer();
 createTexture(4,gl.NEAREST);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,11,11*crests.length,0,gl.RED,gl.UNSIGNED_BYTE,crestPixels());
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 gl.uniform1i(gl.getUniformLocation(world,'crests'),4);
 createTexture(5,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(world,'roomArt'),5);
 interiorKey=null;terminalKey=null;roomArtKey='';
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 framebuffer=gl.createFramebuffer();depth=gl.createRenderbuffer();
 scene=createTexture(0,gl.LINEAR_MIPMAP_LINEAR);lights=createTexture(1,gl.NEAREST);atlas=createTexture(2,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(world,'lamps'),1);gl.uniform1i(gl.getUniformLocation(world,'signs'),2);
 resizeCanvas(true);
}
let renderWidth=0;
function resizeCanvas(force = false){
 width=$('viewport').clientWidth;renderWidth=canvas.clientWidth;height=canvas.clientHeight;
 const auto=display.scale==='Auto';
 const d=Math.min(auto?Math.min(devicePixelRatio,1.25):Number(display.scale)/100,
   Math.sqrt((auto?3e6:5e6)/Math.max(1,renderWidth*height)));
 const targetWidth = Math.max(1, Math.round(renderWidth * d));
 const targetHeight = Math.max(1, Math.round(height * d));
 dirty = true;
 if (!force && canvas.width === targetWidth && canvas.height === targetHeight) return;
 canvas.width = targetWidth;
 canvas.height = targetHeight;
 if(!gl||!scene)return;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,canvas.width,canvas.height);
 gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 gl.viewport(0,0,canvas.width,canvas.height);dirty=true;
}
function roomIndex(b,i){return b.floors?b.floors.indexOf(i):i}
function updateRoomLights(){
 if(!gl||!lights)return;
 const cells=new Uint8Array(48*(city.length+1)*4);
 for(const b of city){
   const rooms=b.f.rooms;
   // Keep the current room and diagnostics visible in very large towers.
   if(rooms.length>48){
     const slots=new Set([0]);
     if(b===selectedBuilding())slots.add(index);
     for(let i=1;i<rooms.length&&slots.size<48;i++)if(rooms[i].issues.length)slots.add(i);
     for(let i=1;slots.size<48;i++)slots.add(i);
     b.floors=[...slots].sort((a,b)=>a-b)
   }else b.floors=null;
   // Only visible bands have pixels. Avoid scanning every hidden room
   // again or searching the 48 slots once per function.
   for (let slot = 0; slot < b.count; slot++) {
     const r = rooms[b.floors ? b.floors[slot] : slot];
     if (!r.issues.length || r.issues[0].building) continue;
     const j=(b.id*48+slot)*4;
     if(r.level==='error')cells[j+(r.issues.some(d=>d.source==='Python parser'&&d.level==='error')?0:2)]=255;
     if(r.level==='warning')cells[j+1]=255;
   }
 }
 gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,48,city.length+1,0,gl.RGBA,gl.UNSIGNED_BYTE,cells);
}
