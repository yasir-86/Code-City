async function openSelectedLine(){
 if(!selectedBuilding())return;
 if(!data.linked){
   if(!embedded&&!data.is_demo)return startEdit();
   notice('Open a project folder to edit Python files.');return
 }
 const r=await sendAction('open',{path:selected,line,revision:data.revision},false);
 if(r)notice('Sent '+selected+' · line '+line+' to PyCharm.')
}
$('settings').onclick=()=>{if($('options').hidden)openSettings(activeSheet);else hideMenus()};
$('link').onclick=$('limits').onclick=()=>openSettings(3);
document.querySelectorAll('.close').forEach(b=>b.onclick=hideMenus);
$('search').onfocus=$('search').oninput=$('search').onclick=()=>showResults();
$('issues').onclick=()=>{if(!$('results').hidden&&showIssues)hideMenus();else showResults(true)};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&inTour()&&e.target===canvas){reset();invalidate();return}
 if(e.key==='Escape'){if(!$('findRow').hidden){closeFind();return}if(!$('explorer').hidden)toggleTree(false);hideMenus();canvas.focus();return}
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='/'&&!e.target.closest('input,button,select,textarea')){e.preventDefault();$('search').focus()}
 if(!$('results').hidden){
  const btns=[...$('matches').children],i=btns.indexOf(e.target);
  if(e.target===$('search')&&e.key==='Enter'){btns[0]?.click();e.preventDefault()}
  if((i>=0||e.target===$('search')||e.target===$('issues'))&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();btns[clamp(i+(e.key==='ArrowDown'?1:-1),0,btns.length-1)]?.focus()
  }
 }
});
$('open').onclick=()=>openPicker('choose_project');
$('ide').onclick=()=>sendAction('choose_ide');
$('demo').onclick=()=>sendAction('demo');

$('watch').onclick=()=>sendAction('watch_report');
$('clear').onclick=()=>sendAction('clear_report');
$('import').onclick=()=>$('reports').click();
$('reports').onchange=async e=>{
 const files=[...e.target.files];e.target.value='';
 if(!files.length)return;
 if(files.length>30||files.some(f=>f.size>5000000)||files.reduce((s,f)=>s+f.size,0)>8500000){notice('Choose up to 30 reports, 5 MB each and 8.5 MB total.');return}
 try{
   const revision=data.revision;
   const r=await sendAction('report',{revision,files:await Promise.all(files.map(async f=>({name:f.name,text:await f.text()})))});
   if(r)notice(r.issues+' snapshot findings · '+r.unmapped+' unmapped · '+r.skipped+' skipped'+(r.limited?' · import cap reached':''))
 }catch{notice('Cannot read report. Check permissions.')}
};
$('rescan').onclick=()=>{hideMenus();refreshProject(true)};
$('jump').onclick=openSelectedLine;
$('collapse').onclick=()=>{$('info').hidden=true;$('showInfo').hidden=false};
$('showInfo').onclick=()=>{$('info').hidden=false;$('showInfo').hidden=true};
for(const id of ['skyline','street','map','focus','reset','plus','minus']){
 $(id).onclick=()=>{
   hideMenus();
   if(id==='street'||id==='focus')focusTower(id==='street');
   else if(id==='plus'||id==='minus')zoom(id==='plus'?1.2:1/1.2);
   else reset(id==='map'?'map':'skyline');
   canvas.focus();invalidate()
 }
}
initWorkspace();initTours();initEditor();
if(embedded)document.body.classList.add('offline');
else{
 window.addEventListener('pagehide',()=>navigator.sendBeacon('action/close',new Blob(['{}'],{type:'application/json'})));
 setInterval(()=>{if(!document.hidden)refreshProject()},limits.pollMs);
 setInterval(()=>{if(document.hidden&&data&&!data.desktop)fetch('action/keep',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{})},45000)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notice('Restoring graphics…')});
canvas.addEventListener('webglcontextrestored',()=>{initRenderer();updateMeshes();updateRoomLights();invalidate()});
if(gl)try{initRenderer()}catch(e){world=null;notice(e.message);console.error(e)}
refreshProject(true);
