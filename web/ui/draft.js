'use strict';
let editing=null,editBusy=false,pendingDiscard='',findCursor=-1;
const editor=$('editor'),draft=$('draft');
const normalized=s=>s.replace(/\r\n?/g,'\n');
const changedDraft=()=>editing&&draft.value!==editing.baseline;
function refreshEditing(fresh){
 if(fresh)resetConsole();
 $('runFile').hidden=!!data.is_demo||!!embedded;
 $('edit').hidden=!!data.is_demo;
 $('firstHome').hidden=!data.is_demo||!!data.home;
 $('quickHome').hidden=!$('firstHome').hidden;
 $('editHint').textContent=data.is_demo?'Demo · Read only':'Edit with Ctrl+E';
 $('homeName').textContent=data.home||'Nightline demo. Choose a folder to open it automatically on this PC.';
 $('pinHome').hidden=!data.canPin;
 $('clearHome').hidden=!data.home;
 $('quickHome').textContent=data.canPin?'Use as default':'Set default folder…';
 if(fresh&&data.startupNotice&&data.is_demo)notice(data.startupNotice);
 if(editing&&!editBusy){
   const current=plots.get(editing.path);
   if(!current||data.revision!==editing.revision){editing.conflict=true;editMessage('Source moved or unavailable. Copy your draft before closing.',true)}
   else if(current.f.stamp!==editing.stamp){editing.conflict=true;editMessage('File changed outside the editor. Compare disk before saving.',true)}
 }
}
function editMessage(message,error=false){
 $('editStatus').textContent=message;$('editStatus').classList.toggle('error',error)
}
function setEditorBusy(busy){
 editBusy=busy;
 for(const id of ['doneEdit','reloadCode','compareCode','saveCode'])$(id).disabled=busy;
 draft.readOnly=busy;
 $('saveCode').disabled=busy||!changedDraft()
}
function editPosition(){
 // Cursor movements can arrive faster than keystrokes. Count newlines
 // without allocating a substring and a line array for every move.
 const value = draft.value, pos = draft.selectionStart;
 let n = 1, previous = -1;
 for (let next = value.indexOf('\n'); next >= 0 && next < pos; next = value.indexOf('\n', previous + 1)) {
   previous = next;
   n++;
 }
 $('caret').textContent = 'Ln ' + n + '   Col ' + (pos - previous);
 $('gutter').dataset.line=n;
 draft.style.backgroundPosition='0 '+(14+(n-1)*24-draft.scrollTop)+'px';
 return n
}
function drawGutter(model=editing){
 const unit=24,offset=draft.scrollTop,first=Math.floor(offset/unit);
 const count=Math.max(0,Math.min(model.lines-first,Math.ceil(draft.clientHeight/unit)+1));
 const nums=$('gutter').firstElementChild;
 nums.textContent=Array.from({length:count},(_,i)=>first+i+1).join('\n');
 nums.style.transform='translateY('+(first*unit-offset)+'px)';
 const layer=$('colorLayer'),ink=layer.firstElementChild;
 layer.style.width=draft.clientWidth+'px';
 layer.style.height=draft.clientHeight+'px';
 ink.style.transform='translate('+(-draft.scrollLeft)+'px,'+(first*unit-offset)+'px)';
 draft.style.backgroundPosition='0 '+(14+(Number($('gutter').dataset.line)-1)*unit-offset)+'px';
 if(model.paintKey===first+':'+count)return;
 model.paintKey=first+':'+count;
 const fragment=document.createDocumentFragment();
 for(const value of model.rows.slice(first,first+count)){
   colorPython(fragment,value);fragment.append(document.createTextNode('\n'))
 }
 ink.replaceChildren(fragment)
}
function lineScroll(n){return Math.max(0,(n-1)*24-draft.clientHeight*.34)}
function focusOffset(start,end=start,scroll=null){
 draft.focus();draft.setSelectionRange(start,end);
 const n=editPosition();draft.scrollTop=scroll??lineScroll(n);
 drawGutter()
}
function prepareRows(value){
 const rows=value.split('\n');
 // Native text shaping takes precedence for bidirectional text or active IME input.
 draft.parentElement.classList.toggle('colored',!/[\u0590-\u08ff\u202a-\u202e\u2066-\u2069]/.test(value));
 return {rows,lines:rows.length,paintKey:''}
}
function changedText(){
 if(!editing)return;
 $('askDiscard').hidden=true;
 Object.assign(editing,prepareRows(draft.value));
 findCursor=-1;$('matchCode').textContent='';
 if(!editing.conflict)editMessage(changedDraft()?'●  Unsaved changes':'Up to date');
 $('saveCode').disabled=editBusy||!changedDraft();
 editPosition();drawGutter()
}
// Align the native editable text with the projected monitor, retaining keyboard
// input, undo, selection, comparison and conflict checks from the regular editor.
function laptopWidth(){return Math.floor(Math.min(width*.85,height*1.34,1200))}
function fitDesk(){
 const room=editing?.inside&&camera.mode==='room'&&selectedBuilding();
 const rect=$('viewport').getBoundingClientRect();
 const w=laptopWidth();
 const fits=room&&w>=640;
 deskWidth=fits&&!editing.expanded?w:0;
 document.body.classList.toggle('atDesk',!!deskWidth);
 editor.classList.toggle('onScreen',!!deskWidth);
 $('expandEdit').hidden=!fits;
 $('expandEdit').textContent=deskWidth?'Expand':'Laptop';
 if(deskWidth){
   editor.style.setProperty('--deskLeft',rect.left+(rect.width-w)/2+'px');
   editor.style.setProperty('--deskTop',rect.top+(rect.height-w*.6)/2+'px');
   editor.style.setProperty('--deskWidth',w+'px')
 }
 invalidate()
}
