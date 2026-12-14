let data=null,selected='',index=0,line=1,tag='',busy=false,showIssues=false,toastTimer,previewId=0;
const selectedBuilding=()=>plots.get(selected);
function createElement(name,cls='',txt=''){
 const e=document.createElement(name);e.className=cls;e.textContent=txt;return e
}
function notice(t){
 clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,4600)
}
function hideMenus(){$('switcher').hidden=$('options').hidden=$('results').hidden=true}
function positionCallout(){
 const b=selectedBuilding(),n=$('callout');n.hidden=true;
 if(!display.label||!b||!gl||!world||inTour())return;
 const [x,y,d]=project(b.x,b.h+crownHeight(b),b.z);
 if(d<0||x<0||x>width||y>height||y<0)return;
 n.textContent=(b.f.level==='error'?'⊗ ':b.f.level==='warning'?'⚠ ':'')+b.f.path.split('/').pop();
 n.hidden=false;
 n.style.left=clamp(x-n.offsetWidth/2,8,width-n.offsetWidth-8)+'px';n.style.top=clamp(y-35,73,height-55)+'px';
}
function issueMarker(lvl){
 const e=createElement('span','dot '+lvl,({ok:'·',warning:'⚠',error:'⊗',info:'ⓘ'})[lvl]);e.title=lvl;return e
}
function selectRoom(b,i=0,at=null,focus=false){
 if(!b)return;
 const switched=b.f.path!==selected;
 selected=b.f.path;index=i;
 const r=b.f.rooms[i];line=at??r.issues[0]?.line??r.line;
 $('info').hidden=false;$('showInfo').hidden=true;
 if(focus)$('info').scrollTop=0;
 hideMenus();if(b.f.rooms.length>48)updateRoomLights();refreshInspector();
 if(inTour()){if(switched)startTour(camera.mode);else syncTour()}
 else if(focus)focusTower(camera.mode==='street',b);
 invalidate()
}
function refreshInspector(){
 syncTree();
 const b=selectedBuilding();
 if(!b){clearReader();$('info').hidden=$('showInfo').hidden=true;return}
 const f=b.f,r=f.rooms[index];
 $('district').textContent=f.district+'  /  '+designs[b.kind];
 $('district').style.color=b.block.color;
 $('filename').textContent=f.path.split('/').pop();
 $('path').title=$('path').textContent=f.path;
 $('meta').textContent=f.lines+' lines  ·  '+functionCount(f)+' functions  ·  '+(f.issues.length?f.issues.length+' issue'+(f.issues.length===1?'':'s'):'No issues');
 $('roomCount').textContent=f.rooms.length>48?'48 of '+f.rooms.length+' shown':f.rooms.length+' floors';
 const list=$('rooms'),frag=document.createDocumentFragment();
 f.rooms.forEach((room,i)=>{
   const btn=createElement('button','room');
   btn.append(issueMarker(room.level),createElement('span','',(room.async?'async ':'')+room.name),createElement('small','','L'+room.line+(room.end!==room.line?'–'+room.end:'')));
   btn.setAttribute('aria-pressed',i===index);btn.onclick=()=>{selectRoom(b,i);list.children[i].focus({preventScroll:true})};
   btn.ondblclick=openSelectedLine;btn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();selectRoom(b,i);openSelectedLine()}};
   frag.append(btn)
 });
 list.replaceChildren(frag);
 $('symbol').replaceChildren(...f.rooms.map((r,i)=>new Option(r.name+'    ·    L'+r.line,i,false,i===index)));
 const active=list.children[index];list.scrollTop=active.offsetTop-list.firstChild.offsetTop-list.clientHeight*.38;
 $('details').replaceChildren();
 for(const d of r.issues){
   const btn=createElement('button',d.level,(d.level==='error'?'⊗ ':d.level==='info'?'ⓘ ':'⚠ ')+(d.severity||d.level).toUpperCase()+' · '+d.text);
   btn.append(createElement('small','',(d.building?'Building alert · ':'')+'Line '+d.line+' · '+d.source+(d.source==='PyCharm'?' snapshot':'')));
   btn.onclick=()=>selectRoom(b,index,d.line,true);
   $('details').append(btn)
 }
 $('location').textContent='Line '+line;
 $('jump').title='Open '+f.path+' at line '+line;
 loadPreview(f,r)
}
function showResults(issues=false){
 showIssues=issues;$('switcher').hidden=$('options').hidden=true;$('results').hidden=false;
 const q=issues?'':$('search').value.trim().toLowerCase(),box=$('matches'),frag=document.createDocumentFragment();
 let count=0;
 function add(b,i,title,sub,at,lvl){
   const btn=createElement('button','match');
   const cell=createElement('span','',title);cell.append(createElement('span','sub',sub));
   btn.append(issueMarker(lvl),cell,createElement('small','','L'+at));
   btn.onclick=()=>{selectRoom(b,i,at,true);canvas.focus()};
   frag.append(btn);count++
 }
 for(const b of city){
   const f=b.f,match=s=>s.toLowerCase().includes(q);
   if(!issues&&(match(f.path)||match(designs[b.kind])))add(b,0,f.path,f.lines+' lines · '+functionCount(f)+' functions',1,f.level);
   if(!issues && q) {
     for (const c of f.classes) {
       if (!match(c.name)) continue;
       const floor = f.rooms.findIndex(r => r.kind === 'class' && r.line === c.line);
       add(b, Math.max(0, floor), c.name, f.path + ' · class', c.line, f.rooms[floor]?.level || 'ok');
     }
   }
   f.rooms.forEach((r,i)=>{
     if(issues)for(const d of r.issues)add(b,i,(d.severity||d.level)+' · '+d.text,f.path+' · '+(d.building?'Building':r.name)+' · '+d.source+(d.source==='PyCharm'?' snapshot':''),d.line,d.level);
     if(!issues&&q&&i&&r.kind!=='class'&&match(r.name))add(b,i,r.name,f.path,r.line,r.level)
   })
 }
 $('resultTitle').textContent=(issues?'Issues':'Search results')+'  ·  '+count;
 if(!count)frag.append(createElement('p','',issues?'No current issues.':'No matches. Try a filename or qualified function name.'));
 box.replaceChildren(frag)
}
