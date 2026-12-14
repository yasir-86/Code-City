// Only one request may own the current ETag. A forced read after a write must
// wait for any in-flight poll before requesting the new revision.
let pendingScan;
function refreshProject(force=false){
 if(busy){
   if(!force)return pendingScan;
   return pendingScan.then(()=>refreshProject(true));
 }
 pendingScan=fetchModel(force);
 return pendingScan;
}
async function fetchModel(force){
 if(embedded){if(!data)applyModel(embedded);$('state').textContent='●  Demo';return}
 busy=true;
 const timer=setTimeout(()=>$('state').textContent='Indexing…',force||!data?0:150);
 try{
   const res=await fetch('model',{cache:'no-store',headers:tag?{'If-None-Match':tag}:{}});
   if(res.status!==304){
     if(!res.ok)throw Error('Scan failed');
     applyModel(await res.json());tag=res.headers.get('ETag')
   }
   $('state').textContent=data?.is_demo?'●  Demo':'●  Saved files'
 }catch(e){$('state').textContent='Scan interrupted · retrying';if(force||!data)notice(e.message)}
 finally{clearTimeout(timer);busy=false;}
}
async function sendAction(name,body={},update=true){
 if(embedded){notice('Start Code City.cmd to use project and IDE tools.');return}
 try{
   const res=await fetch('action/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   const answer=await res.json();if(!answer.ok)throw Error(answer.error);
   if(update&&!answer.cancelled)await refreshProject(true);
   return answer
 }catch(e){
   if(buildingDialog.open)$('constructionStatus').textContent=e.message;
   else if($('editor').open)editMessage(e.message,true);
   else notice(e.message)
 }
}
