function functionCount(file) {
  return file.rooms.reduce((total, room, i) => total + Number(i > 0 && room.kind !== 'class'), 0);
}

function restoreSelection(building, previousFile, previousRoom, fresh) {
  const file = building.f;
  const sameFile = !fresh && previousFile && (previousFile.path === file.path ||
    (previousFile.identity && previousFile.identity === file.identity));
  selected = file.path;

  // Prefer the original declaration when multiple functions share a name.
  index = -1;
  if (sameFile && previousRoom) {
    index = file.rooms.findIndex(r => r.name === previousRoom.name && r.line === previousRoom.line);
    if (index < 0) index = file.rooms.findIndex(r => r.name === previousRoom.name);
  }
  if (index < 0) index = fresh ? Math.max(0, file.rooms.findIndex(r => r.level === 'error')) : 0;

  const room = file.rooms[index];
  if (sameFile && room === previousRoom) return;
  const follow = sameFile && previousRoom?.name === room.name &&
    !previousRoom.issues.length && !room.issues.length;
  line = follow ? clamp(room.line + line - previousRoom.line, room.line, room.end)
                : room.issues[0]?.line ?? room.line;
}

function applyModel(next) {
  const fresh = !data || next.revision !== data.revision;
  // layoutCity() mutates lots in place. Save the old file reference before updating.
  const previousFile = selectedBuilding()?.f;
  const previousRoom = previousFile?.rooms[index];
  if (next.order) {
    const rows = new Map(data.files.map(file => [file.path, file]));
    for (const file of next.files) rows.set(file.path, file);
    next.files = next.order.map(path => rows.get(path));
  }
  if (!data) initSettings(next.display);
  data = next;
  layoutCity(fresh);

  const existing = !fresh && (selectedBuilding() || (previousFile?.identity &&
    city.find(lot => lot.f.identity === previousFile.identity)));
  const building = existing || city.find(lot => lot.f.level === 'error') || city[0];
  if (building) {
    restoreSelection(building, previousFile, previousRoom, fresh);
    if (fresh || !previousFile) {
      $('info').hidden = false;
      $('showInfo').hidden = true;
    }
  } else {
    selected = '';
    if (inTour()) reset();
  }
  if (inTour()) syncTour();
  if (world) updateRoomLights();
  refreshBuildingFilter(fresh);
  if (fresh) {
    hideMenus();
    $('search').value = $('fileFilter').value = '';
    clearReader();
    $('info').scrollTop = 0;
  }
  refreshTree();
  if (!building || previousFile !== building.f || fresh) refreshInspector();
  if (!$('results').hidden) showResults(showIssues);
  updateStatus();
  refreshHistory();
  refreshEditing(fresh);
  invalidate();
}

function updateStatus() {
 let errors = 0, warnings = 0, issues = 0;
 for (const lot of city) {
   for (const issue of lot.f.issues) {
     issues++;
     if (issue.level === 'error') errors++;
     if (issue.level === 'warning') warnings++;
   }
 }
 $('errs').textContent = '⊗ ' + errors;
 $('warns').textContent = '⚠ ' + warnings;
 $('issues').title = issues + ' issues';
 $('projectName').textContent=data.is_demo?'Nightline':data.project;
 $('project').title=(data.is_demo?'Nightline · Bundled demo':data.project)+' · Switch workspace';
 const functions=city.reduce((n,b)=>n+functionCount(b.f),0);
 $('counts').textContent=city.length+(city.length===1?' building':' buildings')+'  ·  '+functions.toLocaleString()+(functions===1?' function':' functions');
 const l=data.limits,skip=[l.ignored&&l.ignored+' ignored',l.links&&l.links+' links',l.oversized&&l.oversized+' >'+limits.bytes/1000+' KB',l.unreadable&&l.unreadable+' unreadable',l.truncated&&limits.files.toLocaleString()+' file limit'].filter(Boolean).join(' · ');
 $('limits').textContent=skip;$('limits').title=skip;
 $('bounds').textContent='Up to '+limits.files.toLocaleString()+' files, '+limits.bytes/1000+' KB each. '+skip;
 $('empty').hidden=!!city.length&&!!world;
 $('empty').textContent=!world?'WebGL2 unavailable. Search and code navigation still work. Try Edge with graphics acceleration.':'No Python files mapped. Check the selected folder, permissions and ignore rules.';
 $('newBuilding').hidden=!data.canCreate;
 $('jump').hidden=!data.linked||!!embedded;
 if(!city.length&&data.canCreate){
   const first=document.createElement('button');
   first.className='primary';
   first.textContent='＋ Build your first Python file';
   first.onclick=newBuilding;
   $('empty').append(first);
 }
 const rep=data.report||{};
 $('link').textContent=embedded?'Offline preview':rep.watched||rep.active||rep.stale?'PyCharm snapshot · '+rep.active+' active · '+rep.stale+' stale'+(rep.watched?' · watching':''):data.linked?'PyCharm linked':'Project settings';
 $('report').textContent=rep.watch_status||'Saved reports only. Re-export after edits.';
 $('link').title=rep.watch_status||$('link').textContent;
 if(rep.watch_status?.startsWith('Waiting'))$('link').textContent='⚠  Report unavailable';
}
