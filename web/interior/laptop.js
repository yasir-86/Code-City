// A seated viewer faces the center of the monitor. Keep the same translation
// for the furniture, the projected DOM editor, and the pointer ray.
const monitor = Object.freeze({
  centerX: -0.18, centerY: -0.02, width: 1.30, height: 0.78, depth: 1.154
});
let deskWidth = 0;
let terminalKey = null, screenStart = 1, screenEnd = 1;

// Hover without GPU readback. Intersect the pointer ray with the glass plane
// in desk coordinates. A click still uses the depth-tested picking pass.
function isDeskTarget(e){
 if(!right||!selectedBuilding())return false;
 const rect=canvas.getBoundingClientRect(),scale=2/(height*focal);
 const x=(e.clientX-rect.left-width/2)*scale,y=(height/2-e.clientY+rect.top)*scale;
 const ray=forward.map((v,i)=>v+x*right[i]+y*up[i]);
 const c=Math.cos(baseYaw),s=Math.sin(baseYaw),d=-s*ray[0]-c*ray[2];
 if(d<=0)return false;
 const slope = (c*ray[0]-s*ray[2])/d;
 const screenX = monitor.depth * slope;
 const screenY = monitor.depth * ray[1]/d;
 if (Math.abs(screenX) <= monitor.width/2 && Math.abs(screenY-monitor.centerY) <= monitor.height/2) return true;
 if (display.architecture !== 'Pixel') return false;
 const cabinetX = 1.183 * slope + monitor.centerX;
 return cabinetX >= .51 && cabinetX <= 1.105 && screenY >= -.53 && screenY <= .439;
}
// Use the same editor in an inert, closed state until the server grants an
// edit session. The GPU screen still supplies depth-tested pointer coordinates.
let screenOffset=0,screenHeight=0,screenScroll=0,returnScroll=null;
function hideLaptop(){
 if(!editor.classList.contains('preview'))return;
 editor.classList.remove('preview','onScreen');editor.inert=false;
 editor.style.removeProperty('transform');editor.style.removeProperty('transform-origin');
 document.body.append(editor);
 draft.value='';terminalKey=null;returnScroll=null
}
function screenRowFraction(n){return (screenOffset+(n-1)*24+12-screenScroll)/screenHeight}
function openLaptopLine(v){
 if(!selectedBuilding()||editBusy||editing)return;
 const y=v*screenHeight-screenOffset;
 const n=1+Math.floor((y+screenScroll)/24);
 const clicked=sourceKey&&y>=0&&n<=screenEnd&&n>=screenStart;
 if(embedded||data.is_demo){
   if(clicked)goLine(n);
   notice(embedded?'Read-only preview. Open a Python file in the desktop app to edit.':'Demo is read-only. Choose Open .py or Open project to edit.');
   return
 }
 startEdit(false,clicked?n:line)
}
// Project the panel with the same right/up/depth basis as the WebGL bezel.
// CSS divides by depth after applying this matrix, including at oblique angles.
function laptopTransform(w){
 const c=Math.cos(baseYaw),s=Math.sin(baseYaw),unit=monitor.width/w,k=height*focal*.5;
 function column(x,y,z){
   const dot=a=>(c*x-s*z)*a[0]+y*a[1]+(-s*x-c*z)*a[2],d=dot(forward);
   return [width*.5*d+k*dot(right),height*.5*d-k*dot(up),0,d]
 }
 return 'matrix3d('+[...column(unit,0,0),...column(0,-unit,0),0,0,1,0,...column(-monitor.width/2,monitor.centerY+monitor.height/2,monitor.depth)].join(',')+')'
}
function refreshLaptop(){
 if(editing||editor.open)return;
 const w=Math.max(640,laptopWidth()),b=selectedBuilding(),r=b.f.rooms[index];
 const key=JSON.stringify([sourceKey,selected,index,line,r.level,display.architecture,display.theme,display.font,w,height,data.is_demo]);
 if(key!==terminalKey){
   terminalKey=key;
   if(!editor.classList.contains('preview')){
     $('laptop').append(editor);editor.inert=true;
     editor.classList.add('preview','onScreen')
   }
   editor.style.setProperty('--deskWidth',w+'px');
   editor.style.setProperty('--codeSize',display.font+'px');
   $('diskPane').hidden=$('askDiscard').hidden=$('editSearch').hidden=true;
   $('expandEdit').hidden=true;
   $('editTitle').textContent=b.f.path;
   $('fullPath').textContent='Floor '+(index+1)+'   /   '+r.name;
   $('previewAction').textContent=data.is_demo||embedded?'Read only':'Edit code';
   $('encoding').textContent=display.architecture;
   const issue=r.issues.find(d=>d.line===line)||r.issues[0];
   editMessage(issue?issue.level+' · L'+issue.line+' · '+issue.text:data.is_demo||embedded?'Demo · Read only':'Click a line to edit',issue?.level==='error');
   draft.readOnly=true;
   const value=sourceKey?normalized(sourceText):'Loading source…';
   if(draft.value!==value)draft.value=value;
   const screenModel=prepareRows(value);
   $('caret').textContent='Ln '+line+'   Col 1';
   $('gutter').dataset.line=line;
   draft.scrollLeft=0;
   const restore=returnScroll?.path===selected&&returnScroll.line===line;
   draft.scrollTop=restore?returnScroll.top:lineScroll(line);
   returnScroll=null;
   drawGutter(screenModel);
   screenScroll=draft.scrollTop;screenHeight=editor.offsetHeight;
   screenOffset=editor.querySelector('.editBody').offsetTop+14;
   screenStart=Math.max(1,1+Math.floor((screenScroll-14)/24));
   screenEnd=Math.min(sourceLines.length,Math.ceil((draft.clientHeight+screenScroll-14)/24))
 }
 editor.style.transform=laptopTransform(w)
}
