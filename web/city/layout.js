function *blockPositions(){
 let x=0,z=0,d=1;yield [0,0];
 for(let n=1;;n++,d=-d){
  for(let j=0;j<n;j++)yield [x+=d,z];
  for(let j=0;j<n;j++)yield [x,z+=d];
 }
}
function layoutCity(fresh,redraw=false){
 const palette=palettes[display.districts];
 if(fresh){plots.clear();blocks=[]}
 if(data.is_demo){
   const districts=['gardens','energy','tools','core','render','harbor','signals','traffic','transit'];
   data.files.sort((a,b)=>districts.indexOf(a.district)-districts.indexOf(b.district));
 }
 const paths=new Set(data.files.map(f=>f.path));
 let rebuild=redraw||fresh||data.files.length!==city.length;
 for(const [k,b] of plots)if(!paths.has(k)){b.block.lots[b.slot]=null;plots.delete(k);rebuild=true}
 const it=blockPositions();
 for(let i=0;i<blocks.length;i++)it.next();
 const edits=[];
 city=data.files.map((f,i)=>{
   let b=plots.get(f.path);
   // Delta responses reuse unchanged file objects and their existing GPU ranges.
   if(!rebuild&&b?.f===f&&b.id===i+1)return b;
   if(!b){
     let block=blocks.find(g=>g.name===f.district&&g.lots.includes(null));
     if(!block){
       block=blocks.find(g=>!g.lots.some(Boolean));
       if(!block){
         const [x,z]=it.next().value;
         block={x:x*12,z:z*9,lots:Array(6).fill(null)};blocks.push(block);
       }
       block.name=f.district;
       block.hue=data.is_demo?([3,0,1,7,4,6,0,3,1][blocks.indexOf(block)]??0):hash(f.district)%palette.length;
     }
     const seed=hash(f.path);
     let slot=data.is_demo&&f.path==='core/scan.py'?5:seed%6;while(block.lots[slot])slot=(slot+1)%6;
     b={block,slot,x:block.x+(slot%3-1)*3.28,z:block.z+(slot<3?-1.64:1.64),seed,style:seed%7};
     plots.set(f.path,b);block.lots[slot]=b;rebuild=true;
   }
   if(b.id!==i+1)rebuild=true;
   b.block.color=palette[b.block.hue];
   b.id=i+1;b.f=f;
   const kind=buildingType(f,b.seed);
   if(kind!==b.kind)rebuild=true;
   b.kind=kind;
   const stretch=display.height==="Compact"?.74:display.height==="Tall"?1.26:1;
   const h=isShop(kind)?1.03+.17*f.rooms.length:stretch*clamp(.96+Math.log2(f.lines+1)*.39+Math.log2(f.rooms.length)*1.21+(b.seed%23)*.081,isTall(kind)?7:3,isTall(kind)?11.5:7.6);
   const count=Math.min(f.rooms.length,48);
   if(b.h!==h||b.count!==count)edits.push(b);
   b.h=h;b.count=count;
   return b;
 });
 const xs=blocks.map(g=>g.x),zs=blocks.map(g=>g.z);
 if(blocks.length){
  cx=(Math.min(...xs)+Math.max(...xs))*.5;cz=(Math.min(...zs)+Math.max(...zs))*.5;
  extent=Math.max(16,Math.max(...xs)-Math.min(...xs)+12,Math.max(...zs)-Math.min(...zs)+9)
 }
 if(fresh){reset();if(city.length===1)focusTower(false,city[0])}
 if(world){if(rebuild)updateMeshes();else if(edits.length)updateMeshes(edits)}
 dirty=true;
}
