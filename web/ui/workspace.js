'use strict';
let sourceText='',sourceKey='',sourceLines=[],issueLines,sourceStart=-1,hits=[],hitAt=-1,treeCurrent;
const lineHeight=23;
const wideLayout=()=>document.body.classList.contains('wide');
function initWorkspace(){
 $('project').onclick=()=>{const show=$('switcher').hidden;hideMenus();$('switcher').hidden=!show};
 $('openFile').onclick=$('switchFiles').onclick=$('treeFile').onclick=()=>openPicker('choose_files');
 $('treeFolder').onclick=$('switchFolder').onclick=()=>openPicker('choose_project');
 $('files').onclick=$('switchTree').onclick=()=>toggleTree(true);
 $('closeTree').onclick=()=>toggleTree(false);
 $('typeFilter').onchange=refreshTree;
 $('fileFilter').oninput=refreshTree;
 $('fileFilter').onkeydown=e=>{if(e.key==='Enter')$('tree').querySelector('button')?.click()};
 $('symbol').onchange=e=>selectRoom(selectedBuilding(),Number(e.target.value));
 $('expand').onclick=()=>setWide(!wideLayout());
 $('copyBtn').onclick=copySource;
 $('findBtn').onclick=openFind;
 $('endFind').onclick=closeFind;
 $('nextHit').onclick=()=>nextHit(1);
 $('prevHit').onclick=()=>nextHit(-1);
 $('inFile').oninput=findText;
 $('inFile').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nextHit(e.shiftKey?-1:1)}};
 $('source').onscroll=()=>paintSource(false);
 $('source').onclick=e=>{const n=e.target.closest('[data-n]');if(n){const top=$('source').scrollTop;goLine(Number(n.dataset.n));$('source').scrollTop=top;paintSource(true)}};
 $('source').ondblclick=e=>{if(e.target.closest('[data-n]'))openSelectedLine()};
 document.addEventListener('keydown',e=>{
   if(!e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,select,textarea'))return;
   const k=e.key.toLowerCase();
   if(!['o','b','f'].includes(k))return;
   e.preventDefault();
   if(k==='o')openPicker(e.shiftKey?'choose_project':'choose_files');
   if(k==='b')toggleTree($('explorer').hidden);
   if(k==='f'&&selectedBuilding())openFind();
 });
 document.addEventListener('pointerdown',e=>{
   if(!e.target.closest('header,.popup'))hideMenus();
   if(!$('explorer').hidden&&!e.target.closest('#explorer,#files'))toggleTree(false)
 });
 const grip=$('grip');
 function resizePanel(w){
   const panel=clamp(w,310,Math.max(320,innerWidth-390));
   $('info').style.width=panel+'px';setWide(panel>innerWidth*.43,true)
 }
 grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);e.preventDefault()};
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))resizePanel(innerWidth-e.clientX)};
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resizePanel($('info').clientWidth+(e.key==='ArrowLeft'?40:-40))}};
 grip.ondblclick=()=>setWide(false);
 new ResizeObserver(()=>paintSource(true)).observe($('source'))
}
function setWide(wide,manual=false){
 if(!manual)$('info').style.width='';
 document.body.classList.toggle('wide',wide);
 $('expandLabel').textContent=wide?'Split':'Expand';
 $('expand').setAttribute('aria-pressed',wide);
 if(!manual)requestAnimationFrame(()=>revealLine(line));
 invalidate()
}
async function openPicker(name){
 hideMenus();toggleTree(false);
 const result=await sendAction(name);
 if(result?.focus&&plots.has(result.focus))selectRoom(plots.get(result.focus),0,1,true)
}
function refreshHistory(){
 const frag=document.createDocumentFragment();
 for(const item of data.recent||[]){
   const btn=createElement('button','entry');
   btn.append(createElement('b','',item.name),createElement('small','',(item.files?'Files · ':'Folder · ')+item.path));
   btn.title=item.path;
   btn.onclick=()=>sendAction('recent',{id:item.id});
   frag.append(btn)
 }
 if(!frag.childNodes.length)frag.append(createElement('p','','Open a folder or a Python file to add it here.'));
 $('history').replaceChildren(frag)
}
function toggleTree(open){
 hideMenus();$('explorer').hidden=!open;
 if(open){
   refreshTree();$('fileFilter').focus();$('fileFilter').select();
   treeCurrent?.scrollIntoView({block:'center'})
 }
}
function refreshTree(){
 if($('explorer').hidden||!data)return;
 const q=$('fileFilter').value.trim().toLowerCase(),groups=new Map(),tree=$('tree'),frag=document.createDocumentFragment();
 for(const b of city){
   if($('typeFilter').value!==''&&b.kind!==Number($('typeFilter').value))continue;
   if(!b.f.path.toLowerCase().includes(q)&&!designs[b.kind].toLowerCase().includes(q))continue;
   if(!groups.has(b.f.district))groups.set(b.f.district,[]);
   groups.get(b.f.district).push(b)
 }
 const closed=new Set([...tree.querySelectorAll('details:not([open])')].map(d=>d.dataset.name));
 for(const name of [...groups.keys()].sort()){
   const files=groups.get(name),group=createElement('details'),title=createElement('summary','',name);
   group.dataset.name=name;
   title.style.color=files[0].block.color;
   title.append(createElement('small','',files.length));
   group.open=!!q||!closed.has(name);
   group.append(title);
   for(const b of files){
     const btn=createElement('button','entry');
     btn.append(issueMarker(b.f.level),createElement('span','',b.f.path.split('/').pop()),createElement('small','',functionCount(b.f)));
     btn.title=b.f.path;btn.dataset.path=b.f.path;
     btn.onclick=()=>{toggleTree(false);selectRoom(b,0,1,true);canvas.focus()};
     group.append(btn)
   }
   frag.append(group)
 }
 if(!groups.size)frag.append(createElement('p','',q?'No matching Python files.':'No Python files mapped.'));
 tree.replaceChildren(frag);syncTree()
}
function syncTree(){
 treeCurrent=null;
 if(!$('explorer').hidden)for(const btn of $('tree').querySelectorAll('button')){
   const current=btn.dataset.path===selected;
   btn.setAttribute('aria-pressed',current);
   if(current){treeCurrent=btn;btn.parentElement.open=true}
 }
}
function clearReader(){
 previewId++;sourceText='';sourceKey='';sourceLines=[];sourceStart=-1;hits=[];hitAt=-1;
 $('source').replaceChildren();$('inFile').value='';$('found').textContent=''
}
async function loadPreview(f){
 const key=JSON.stringify([data.revision,f.path,f.stamp]);
 issueLines=new Map(f.issues.map(d=>[d.line,d.level]));
 if(key!==sourceKey){
   const id=++previewId;
   sourceLines=[];sourceKey='';sourceText='';sourceStart=-1;
   $('source').textContent='Loading source…';
   const result=embedded?{text:f.source}:await sendAction('preview',{path:f.path,line,revision:data.revision,full:true},false);
   if(id!==previewId)return;
   if(!result){$('source').textContent='Preview unavailable. Select another file or refresh.';return}
   sourceKey=key;sourceText=result.text;
   sourceLines=sourceText.split(/\r\n|\r|\n/);
   if(sourceLines.at(-1)==='')sourceLines.pop();
   $('source').scrollLeft=0;
   findText()
 }
 revealLine(line);if(inTour())invalidate()
}
function revealLine(n){
 const box=$('source');
 if(!sourceKey)return;
 const top=Math.max(0,(n-1)*lineHeight-box.clientHeight*.33);
 paintSource(true,top);
 box.scrollTop=top;
 paintSource(true)
}
function colorPython(row,text){
   if(text.length>3000)row.append(document.createTextNode(text));
   else for(const part of text.split(/('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|#.*$|\b(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|if|import|in|is|lambda|None|not|or|pass|raise|return|self|True|try|while|with|yield|\d+)\b)/g).entries()){
     const [j,t]=part;
     if(t)row.append(j%2?createElement('span',t[0]==='#'?'comment':/^['"]/.test(t)?'str':/^\d/.test(t)?'number':'kw',t):document.createTextNode(t))
   }
}
function paintSource(force,scroll=$('source').scrollTop){
 const box=$('source');
 if(!sourceKey||!box.clientHeight)return;
 const virtual=sourceLines.length>600;
 const first=virtual?Math.max(0,Math.floor(scroll/lineHeight)-18):0;
 if(!force&&first===sourceStart)return;
 sourceStart=first;
 const limit=virtual?Math.min(sourceLines.length,first+36+Math.ceil(box.clientHeight/lineHeight)):sourceLines.length;
 const frag=document.createDocumentFragment();
 const pad=n=>{const d=createElement('div');d.style.height=n*lineHeight+'px';frag.append(d)};
 if(first)pad(first);
 if(!sourceLines.length)frag.append(createElement('p','','Empty file'));
 const query=$('inFile').value.toLowerCase();
 for(let i=first;i<limit;i++){
   const n=i+1,row=createElement('div','code '+(issueLines.get(n)||'')+(n===line?' active':''));
   const num=createElement('button','lineNo',n);
   num.dataset.n=n;num.tabIndex=-1;num.title='Select line '+n;
   if(query&&!query.startsWith(':')&&sourceLines[i].toLowerCase().includes(query))row.classList.add('found');
   row.append(num);
   const text=sourceLines[i];
   colorPython(row,text);
   frag.append(row)
 }
 if(limit<sourceLines.length)pad(sourceLines.length-limit);
 box.replaceChildren(frag)
}
function goLine(n){
 const b=selectedBuilding();if(!b||!sourceKey||n<1||n>sourceLines.length)return;
 let room=0;
 for(let i=1;i<b.f.rooms.length;i++){
   const r=b.f.rooms[i];if(r.line<=n&&r.end>=n)room=i
 }
 selectRoom(b,room,n)
}
function openFind(){
 if(!selectedBuilding())return;
 hideMenus();$('showInfo').hidden=true;$('info').hidden=false;$('findRow').hidden=false;
 if(innerHeight<700)setWide(true);
 $('inFile').focus();$('inFile').select();findText()
}
function closeFind(){
 $('findRow').hidden=true;$('inFile').value='';findText();$('source').focus()
}
function findText(){
 const q=$('inFile').value.toLowerCase();
 hits=[];hitAt=-1;
 if(/^:\d+$/.test(q)){
   const n=Number(q.slice(1));
   if(n>0&&n<=sourceLines.length)hits=[n]
 }else if(q)sourceLines.forEach((s,i)=>{if(s.toLowerCase().includes(q))hits.push(i+1)});
 $('found').textContent=q?hits.length+' lines':'';
 paintSource(true)
}
function nextHit(dir){
 if(!hits.length)return;
 hitAt=hitAt<0?(dir<0?hits.length-1:0):(hitAt+dir+hits.length)%hits.length;
 $('found').textContent=(hitAt+1)+' / '+hits.length;
 goLine(hits[hitAt])
}
async function copySource(){
 if(!sourceKey)return;
 const text=sourceText;
 try{
   await navigator.clipboard.writeText(text)
 }catch{
   const area=createElement('textarea');area.value=text;area.style.position='fixed';area.style.left='-9999px';document.body.append(area);area.select();
   const ok=document.execCommand('copy');area.remove();
   if(!ok){notice('Clipboard access unavailable. Select text and press Ctrl+C.');return}
 }
 notice('Copied '+selected)
}
