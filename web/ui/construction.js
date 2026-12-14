// Bind once. A project switch invalidates the revision held by this dialog.
const buildingDialog = $('construction');
let buildingRevision;

function buildingBusy(busy) {
  for (const control of $('buildingForm').elements) control.disabled = busy;
  buildingDialog.oncancel = busy ? event => event.preventDefault() : null;
}

async function newBuilding() {
  if (!data?.canCreate || document.querySelector('dialog[open]')) return;
  hideMenus();
  buildingRevision = data.revision;
  $('newName').value = '';
  $('destination').replaceChildren();
  $('constructionStatus').textContent = 'Checking available districts…';
  buildingBusy(true);
  buildingDialog.showModal();
  const answer = await sendAction('folders', {revision: buildingRevision}, false);
  buildingBusy(false);
  if (!answer) {
    $('buildFile').disabled = true;
    return;
  }
  const district = selected.slice(0, Math.max(0, selected.lastIndexOf('/')));
  for (const folder of answer.folders) {
    $('destination').add(new Option(folder || data.project + ' (root)', folder, false, folder === district));
  }
  $('constructionStatus').textContent = 'Creates an empty Python file. Add functions to build floors.';
  $('newName').focus();
}

$('buildingForm').onsubmit = async event => {
  event.preventDefault();
  if ($('buildFile').disabled) return;
  const request = {revision: buildingRevision, folder: $('destination').value, filename: $('newName').value};
  buildingBusy(true);
  $('constructionStatus').textContent = 'Building…';
  const answer = await sendAction('create_file', request, false);
  if (!answer) {
    buildingBusy(false);
    $('newName').focus();
    return;
  }
  // Keep the modal up until any older poll and our own refresh have completed.
  await refreshProject(true);
  buildingBusy(false);
  buildingDialog.close();
  const building = plots.get(answer.path);
  if (data.revision !== request.revision || !building) {
    notice('Created ' + answer.path + '. Check the project and index status.');
    return;
  }
  $('fileFilter').value = $('typeFilter').value = $('search').value = '';
  refreshTree();
  selectRoom(building, 0, 1, true);
  if (world) startTour('room');
  await startEdit();
};

buildingDialog.onkeydown = event => event.stopPropagation();
$('cancelBuilding').onclick = () => buildingDialog.close();
$('newBuilding').onclick = newBuilding;
document.addEventListener('keydown', event => {
  if (event.ctrlKey && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'n'
      && data?.canCreate && !document.querySelector('dialog[open]')
      && !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    newBuilding();
  }
});
