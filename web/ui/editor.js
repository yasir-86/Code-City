async function startEdit(reload=false,atLine=line){
 if(editBusy||embedded||!data||(!reload&&(!selectedBuilding()||data.is_demo)))return;
 const target=reload?{path:editing.path,revision:editing.revision}:{path:selected,revision:data.revision};
 const at=reload?editPosition():atLine;
 setEditorBusy(true);
 const response=await sendAction('edit',target,false);
 if(!response){setEditorBusy(false);return}
 const fromScreen=editor.classList.contains('preview');
 const origin=fromScreen&&camera.mode==='room'?editor.getBoundingClientRect():null;
 const scroll=fromScreen&&draft.value===normalized(response.text)?screenScroll:null;
 hideLaptop();
 editing={...target,inside:reload?editing.inside:camera.mode==='room',expanded:reload&&editing.expanded,token:response.token,baseline:normalized(response.text),stamp:plots.get(target.path)?.f.stamp};
 hideMenus();$('diskPane').hidden=$('askDiscard').hidden=$('editSearch').hidden=true;
 $('queryCode').value='';
 $('editTitle').textContent=target.path;
 $('fullPath').textContent=$('fullPath').title=response.location;
 $('encoding').textContent=response.encoding.toUpperCase()+'  ·  '+(response.text.includes('\r\n')?'CRLF':response.text.includes('\r')?'CR':'LF');
 $('tabSize').value=/^\t+\S/m.test(response.text)?'tab':/^  \S/m.test(response.text)?'2':'4';
 editor.style.setProperty('--codeSize',display.font+'px');
 draft.value=editing.baseline;
 fitDesk();
 if(!editor.open)editor.showModal();
 dockConsole();
 if(fromScreen&&selected===target.path&&line!==at)goLine(at);
 editMessage('Up to date');setEditorBusy(false);changedText();
 const lines=editing.rows,row=clamp(at-1,0,lines.length-1);
 focusOffset(lines.slice(0,row).reduce((n,s)=>n+s.length+1,0),undefined,deskWidth?scroll:null);
 if(origin&&motionEnabled()&&origin.width>0&&origin.width<innerWidth*1.5){
   const end=editor.getBoundingClientRect();
   const x=origin.left-end.left+(origin.width-end.width)/2,y=origin.top-end.top+(origin.height-end.height)/2;
   editor.animate([{transform:'translate('+x+'px,'+y+'px) scale('+origin.width/end.width+','+origin.height/end.height+')'},{transform:'none'}],{duration:155,easing:'ease-out'})
 }
}
function editRequest(name,extra={}){
 const {path,revision,token}=editing;
 return sendAction(name,{path,revision,token,...extra},false)
}
async function saveDraft(){
 if(editBusy||!changedDraft())return;
 $('askDiscard').hidden=true;
 setEditorBusy(true);editMessage('Saving…');
 const value=draft.value;
 const result=await editRequest('save_source',{text:value});
 if(!result)editing.conflict=true;
 if(result){
   editing.conflict=false;editing.baseline=value;
   $('diskPane').hidden=true;
   await refreshProject(true);
   editing.stamp=plots.get(editing.path)?.f.stamp;
   const d=result.issues[0];
   editMessage(d?'Saved  ·  '+d.level+' at line '+d.line+'  ·  '+d.text:'✓  Saved to original file',d?.level==='error');
   if(selected===editing.path&&selectedBuilding())goLine(editPosition())
 }
 setEditorBusy(false);draft.focus()
}
async function leaveEdit(mode,confirmed=false){
 if(editBusy||!editing)return;
 if(changedDraft()&&!confirmed){
   pendingDiscard=mode;
   $('askText').textContent=mode==='reload'?'Discard edits and reload the file?':'Discard unsaved changes?';
   $('askDiscard').hidden=false;$('keepDraft').focus();return
 }
 $('askDiscard').hidden=true;
 if(mode==='reload'){await startEdit(true);return}
 setEditorBusy(true);await editRequest('end_edit');
 const target=editing.path,n=editPosition(),inside=editing.inside;
 if(deskWidth&&!changedDraft()&&(n-1)*24>=draft.scrollTop-14&&n*24+14<=draft.scrollTop+draft.clientHeight){
   returnScroll={path:target,line:n,top:draft.scrollTop}
 }
 editing=null;editor.close();dockConsole();fitDesk();draft.value='';$('diskText').value='';
 setEditorBusy(false);
 if(selected===target&&selectedBuilding())goLine(n);
 if(inside){terminalKey=null;canvas.focus()}else $('edit').focus()
}
function replaceSelection(text){
 draft.focus();
 // Native insertText keeps the WebView's undo and redo stack.
 if(!document.execCommand('insertText',false,text)){
   draft.setRangeText(text,draft.selectionStart,draft.selectionEnd,'end');changedText()
 }
}
function indentCode(e){
 const start=draft.selectionStart,end=draft.selectionEnd,s=draft.value;
 const first=s.lastIndexOf('\n',start-1)+1;
 const size=$('tabSize').value,tab=size==='tab'?'\t':' '.repeat(Number(size));
 if(e.key==='Enter'){
   const before=s.slice(first,start);
   replaceSelection('\n'+before.match(/^[ \t]*/)[0]+(/:\s*(#.*)?$/.test(before)?tab:''));return
 }
 if(!e.shiftKey&&start===end){replaceSelection(tab);return}
 const last=end>start&&s[end-1]==='\n'?end-1:end;
 const block=s.slice(first,last).split('\n').map(t=>e.shiftKey?t.replace(new RegExp('^(\\t| {1,'+tab.length+'})'),''):tab+t).join('\n');
 draft.setSelectionRange(first,last);
 replaceSelection(block);
 draft.setSelectionRange(first===last?first+block.length:first,first+block.length)
}
function searchDraft(dir){
 const q=$('queryCode').value;
 if(!q)return;
 const s=draft.value;
 if(/^:\d+$/.test(q)){
   const n=clamp(Number(q.slice(1)),1,editing.lines);
   focusOffset(s.split('\n').slice(0,n-1).reduce((a,t)=>a+t.length+1,0));return
 }
 const from=findCursor<0?draft.selectionStart:findCursor+(dir===1?1:-1);
 let p=dir===1?s.indexOf(q,from):from<0?-1:s.lastIndexOf(q,from);
 if(p<0)p=dir===1?s.indexOf(q):s.lastIndexOf(q);
 $('matchCode').textContent=p<0?'No match':'';
 if(p>=0){findCursor=p;focusOffset(p,p+q.length)}
}
function initEditor(){
 async function setHome(name){
   const result=await sendAction(name,{revision:data?.revision});
   if(result&&!result.cancelled){hideMenus();notice(name==='clear_home'?'Nightline will open at startup.':'Default folder saved on this PC.')}
 }
 $('firstHome').onclick=$('setHome').onclick=$('chooseHome').onclick=()=>setHome('choose_home');
 $('clearHome').onclick=()=>setHome('clear_home');
 $('pinHome').onclick=()=>setHome('pin_home');
 $('quickHome').onclick=()=>setHome(data.canPin?'pin_home':'choose_home');
 $('edit').onclick=()=>startEdit();
 $('expandEdit').onclick=()=>{editing.expanded=!editing.expanded;fitDesk();draft.focus()};
 new ResizeObserver(()=>{if(editing?.inside)fitDesk()}).observe($('viewport'));
 $('saveCode').onclick=saveDraft;
 $('doneEdit').onclick=()=>leaveEdit('close');
 $('reloadCode').onclick=()=>leaveEdit('reload');
 $('keepDraft').onclick=()=>{$('askDiscard').hidden=true;draft.focus()};
 $('discardDraft').onclick=()=>leaveEdit(pendingDiscard,true);
 $('compareCode').onclick=async()=>{
   setEditorBusy(true);
   const result=await editRequest('compare');
   if(result){
     $('diskText').value=normalized(result.text);$('diskPane').hidden=false;
     $('diskText').scrollTop=draft.scrollTop;
     editMessage(result.changed?'Disk changed. Copy your edits before reloading.':'Saved version on the right',result.changed)
   }
   setEditorBusy(false)
 };
 $('closeDisk').onclick=()=>{$('diskPane').hidden=true;draft.focus()};
 $('findEdit').onclick=()=>{$('editSearch').hidden=false;$('queryCode').focus();$('queryCode').select()};
 $('queryCode').oninput=()=>findCursor=-1;
 $('nextCode').onclick=()=>searchDraft(1);$('backCode').onclick=()=>searchDraft(-1);
 $('hideSearch').onclick=()=>{$('editSearch').hidden=true;draft.focus()};
 draft.oninput=changedText;
 draft.oncompositionstart=()=>draft.parentElement.classList.add('composing');
 draft.oncompositionend=()=>draft.parentElement.classList.remove('composing');
 draft.onscroll=()=>{if(editing)drawGutter()};
 draft.onselectionchange=()=>{if(editing)editPosition()};
 new ResizeObserver(()=>{if(editing)drawGutter()}).observe(draft);
 editor.oncancel=e=>{e.preventDefault();leaveEdit('close')};
 window.addEventListener('beforeunload',e=>{if(changedDraft()){e.preventDefault();e.returnValue=true}});
 window.addEventListener('keydown',e=>{
   if($('runTrust').open)return;
   const k=e.key.toLowerCase();
   if($('arcade').open||$('construction').open)return;
   if(!editor.open){
     if(e.ctrlKey&&k==='e'&&!embedded&&!data?.is_demo&&!e.target.closest('input,select,textarea')){
       e.preventDefault();startEdit()
     }
     return
   }
   e.stopPropagation();
   if(e.isComposing)return;
   if(e.ctrlKey&&k==='s'){e.preventDefault();saveDraft()}
   else if(e.ctrlKey&&k==='f'){e.preventDefault();$('findEdit').click()}
   else if(k==='escape'){
     e.preventDefault();
     if(!$('askDiscard').hidden)$('keepDraft').click();
     else if(!$('editSearch').hidden)$('hideSearch').click();
     else if(!$('diskPane').hidden)$('closeDisk').click();
     else leaveEdit('close')
   }else if(k==='enter'&&e.target===$('queryCode')){e.preventDefault();searchDraft(e.shiftKey?-1:1)}
   else if(k==='f3'){e.preventDefault();searchDraft(e.shiftKey?-1:1)}
   else if(e.target===draft&&!editBusy&&!e.altKey&&!e.ctrlKey&&(k==='tab'||k==='enter')){
     e.preventDefault();indentCode(e)
   }
 },true)
}
