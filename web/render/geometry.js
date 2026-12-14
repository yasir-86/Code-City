function updateMeshes(edits){
 let vertices=new Float32Array(edits?32768:1024*1024),cursor=0;
 if (!edits) signSlots.clear();
 function quad(a,b,c,d,col,k=0,id=0,seed=0,num=0,len=1,y0=0,y1=1,x0=0){
  if(cursor+72>vertices.length){const larger=new Float32Array(vertices.length*2);larger.set(vertices);vertices=larger}
  function writeVertex(p,u,v){
   vertices[cursor++]=p[0];vertices[cursor++]=p[1];vertices[cursor++]=p[2];vertices[cursor++]=u;vertices[cursor++]=v;
   vertices[cursor++]=col[0];vertices[cursor++]=col[1];vertices[cursor++]=col[2];vertices[cursor++]=k;vertices[cursor++]=id;vertices[cursor++]=seed;vertices[cursor++]=num;
  }
  writeVertex(a,x0,y0);writeVertex(b,len,y0);writeVertex(c,len,y1);writeVertex(a,x0,y0);writeVertex(c,len,y1);writeVertex(d,x0,y1)
 }
 function plane(x,z,w,d,y,col,k=0,id=0){
   const l=x-w/2,r=x+w/2,t=z-d/2,b=z+d/2;
   quad([l,y,t],[r,y,t],[r,y,b],[l,y,b],col,k,id)
 }
 const metal=[.065,.09,.17],roof=[.095,.14,.24],black=[.02,.03,.081],ice=[.6,.96,1],pink=[1,.085,.29],warm=[1,.72,.4];
 const scaleColor=(c,s)=>c.map(t=>t*s);
 function box(x,z,w,d,y,h,col,id=0,k=0,t=0,dir=0){
   const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2,Y=y+h;
   const p=[[l,a],[l,b],[r,b],[r,a]];
   for(let i=0;i<4;i++){
    const [u,v]=p[i],[g,j]=p[(i+1)%4];
    quad([u,y,v],[g,y,j],[g,Y,j],[u,Y,v],i%2?col:scaleColor(col,.79),k,id,t,dir)
   }
   quad([l,Y,a],[r,Y,a],[r,Y,b],[l,Y,b],col,k,id,t,dir)
 }
 function sign(x,z,y,w,h,col,label,id=0){
   const text = label.toUpperCase();
   let slot = signSlots.get(text);
   if (slot === undefined) {
     if (edits || signSlots.size >= 512) return;
     slot = signSlots.size;
     signSlots.set(text, slot);
   }
   const a = (slot % 8) * 256;
   const b = Math.floor(slot / 8) * 32;
   quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,4,id,0,0,(a+256)/2048,b+32,b,a/2048)
 }
 const kit={quad,box,sign,plane,metal,roof,black,ice,warm,pink,scaleColor};
 if(edits==='inside'){
   buildInterior(kit);
   roomCount=cursor/12;bindMesh(roomBuffer);
   gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,cursor),gl.STATIC_DRAW);
   bindMesh(buffer);return
 }
 function tower(b){buildLandmark(b,kit)}
 function sidewalk(g){
  const {x,z}=g,c=rgb(g.color);
  box(x,z,10.28,7.28,.01,.083,roof);
  plane(x,z,10.18,7.18,.096,metal,3);
  plane(x,z,10.16,.52,.103,black);
  for(const dir of [-1,1]){
   plane(x,z+dir*3.59,9.92,.038,.104,scaleColor(c,.8));
   plane(x+dir*5.085,z,.043,6.95,.104,scaleColor(c,.7));
  }
  for(let i=0;i<6;i++){
   if(g.lots[i])continue;
   const X=x+(i%3-1)*3.28,Z=z+(i<3?-1.64:1.64);
   plane(X,Z,2.44,2.18,.105,scaleColor(c,.28));plane(X,Z,2.38,2.12,.11,metal,3);
   for(let j=-1;j<=1;j++){
    box(X+j*.64,Z,.38,.38,.11,.17,roof);
    box(X+j*.64,Z,.34,.34,.28,.036,c);
    box(X+j*.64,Z,.25,.25,.316,.26,[.024,.19,.21]);
   }
  }
 }
 function details(g){
   const {x,z}=g,c=rgb(g.color);
   for(const dir of [-1,1]){
    if(display.streets!=='Off'){
    for(const dx of [-4.85,-1.62,1.62,4.85]){
     const X=x+dx,Z=z+dir*3.45;
     box(X,Z,.039,.039,.1,.84,roof);
     box(X,Z+dir*.134,.045,.29,.94,.048,ice);
     plane(X,Z+dir*.35,.78,.52,.018,[.19,.39,.61],5);
    }
    box(x-2.69,z+dir*3.3,.048,.048,.1,.53,metal);
    sign(x-2.69,z+dir*3.3,.57,dir*1.35,.23,c,(g.name.split('/').pop()+'  /  '+(dir===1?'E':'W')));
    }
   }
   if(display.traffic)cars(x,z+4.5,c,hash(g.name)%10);
 }
 function cars(x,z,c,seed){
   for(const dir of [-1,1]){
    for(let j=0;j<2;j++){
     const t=seed+j*5+(dir+1)*.8;
     const Z=z+dir*.37;
     for(const s of [-1,1]){
       const a=x+s*.24,b=x+s*(s===dir?1.15:.68);
       quad([a,.012,Z-.16],[b,.012,Z-.23],[b,.012,Z+.23],[a,.012,Z+.16],s===dir?ice:pink,7,0,t,dir)
     }
     box(x,Z,.54,.23,.04,.14,j ? [.19,.38,.55] : [.48,.19,.43],0,6,t,dir);
     box(x,Z,.32,.227,.18,.067,[.065,.12,.21],0,6,t,dir);
     box(x,Z,.24,.229,.247,.012,scaleColor(c,.75),0,6,t,dir);
     for(const s of [-1,1]){
       box(x+.164*s,Z,.09,.246,.016,.086,black,0,6,t,dir);
       box(x+.164*s,Z,.046,.25,.036,.047,roof,0,6,t,dir);
       box(x,Z+.117*s,.43,.009,.137,.009,c,0,6,t,dir)
     }
     for(const s of [-1,1])for(const lane of [-1,1]){
      box(x+s*.277,Z+lane*.075,.032,.068,.074,.071,s===dir?ice:pink,0,6,t,dir)
     }
    }
   }
 }
 if(edits){
  for(const b of edits){
    cursor=0;tower(b);
    gl.bufferSubData(gl.ARRAY_BUFFER,b.offset*4,vertices.subarray(0,cursor))
  }
  return;
 }
 // Continue the same streets past the project boundary. Scenery always has pick ID zero.
 function surroundings(){
   if(!blocks.length)return;
   const taken=new Set(blocks.map(g=>g.x+','+g.z));
   const dx=Math.max(...blocks.map(g=>g.x)),dz=Math.max(...blocks.map(g=>g.z));
   const left=2*cx-dx,back=2*cz-dz;
   const radius=display.backdrop==='Horizon'?0:display.backdrop==='Near'?1:extent>110?2:4;
   for(let z=back-9*radius;z<=dz+9*radius;z+=9){
    for(let x=left-12*radius;x<=dx+12*radius;x+=12){
     if(taken.has(x+','+z))continue;
     const range=Math.max((left-x)/12,(x-dx)/12,(back-z)/9,(z-dz)/9,0);
     plane(x,z,12.005,9.005,0,black,10);
     let seed=hash(x+':'+z);
     function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
     for(const i of [-1,0,1])for(const j of [-1,1]){
       const X=x+i*3.3+(random()-.5)*.25,Z=z+j*1.78;
       const w=1.6+random()*1.3,d=1.65+random()*1.16;
       const h=.5+random()*1.33+Math.pow(random(),2.6)*Math.max(.85,range-.7)*5.75;
       const ink=rgb(['#576bcd','#468ac9','#8354bc','#55b5dc','#8f6ccd'][Math.floor(random()*5)]);
       const t=random();
       const start=cursor/12;
       box(X,Z,w,d,0,h,ink,0,8,seed%89,t);
       box(X,Z,w*.63,d*.75,h,.22,metal,0,9);
       if(h>5&&t>.48){
         box(X,Z,.076,.076,h,.94,roof,0,9);
         box(X,Z,.132,.132,h+.94,.145,pink,0,9)
       }
       blockers.push({x:X,z:Z,height:h+1.1,start,end:cursor/12});
     }
    }
   }
 }
 ranges=[];blockers=[];
 for(const g of blocks){
  plane(g.x,g.z,12.006,9.006,0,black,2);sidewalk(g);
  for(const b of g.lots)if(b){b.offset=cursor;tower(b);blockers.push({x:b.x,z:b.z,lot:b,start:b.offset/12,end:cursor/12})}
 }
 surroundings();
 total=cursor/12;
 for(const g of blocks){
   const start=cursor/12;if(display.streets!=="Off"||display.traffic)details(g);ranges.push({g,start,count:cursor/12-start});
 }
 // Reuse one extra pair of lanes on the sides of the active Ride block.
 // No per-block vertex cost for side traffic on large projects.
 rideLanes=null;
 if(display.traffic){
   const start=cursor/12;
   cars(0,0,ice,2);
   rideLanes={start,count:cursor/12-start}
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,cursor),gl.STATIC_DRAW);
 uploadSigns();
}
