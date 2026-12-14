// One console follows the user between the street, the laptop and the editor.
const consolePanel = $('runPanel');
let program = null, launching = false, flashEnd = 0;

function dockConsole() {
  const host = editor.open ? editor : $('viewport');
  if (consolePanel.parentNode !== host) host.append(consolePanel);
}

function updateRunControls() {
  const active = program?.active;
  for (const id of ['runFile', 'runDraft']) {
    $(id).textContent = active ? '▣ Console' : '▶ Run';
    $(id).disabled = launching;
  }
  $('stopRun').disabled = $('runInput').disabled = $('sendLine').disabled = !active;
}

function resetConsole() {
  program = null;
  flashEnd = 0;
  consolePanel.hidden = true;
  $('runOutput').textContent = $('runInput').value = '';
  updateRunControls();
}

function showConsole() {
  if (!editor.open && wideLayout() && innerWidth <= 980) setWide(false);
  dockConsole();
  consolePanel.hidden = false;
  if (program.active) $('runInput').focus();
}

function writeConsole(text) {
  if (!text) return;
  const log = $('runOutput');
  const bottom = log.scrollHeight - log.clientHeight - log.scrollTop < 24;
  log.textContent = (log.textContent + text).slice(-65536);
  if (bottom) log.scrollTop = log.scrollHeight;
}

async function pollRun(run) {
  if (program !== run) return;
  const result = await sendAction('run_status', run.request, false);
  if (program !== run) return;
  if (!result) {
    $('runState').textContent = 'Retrying';
    setTimeout(() => pollRun(run), 1500);
    return;
  }
  $('runState').textContent = 'Running';
  writeConsole(result.text);
  if (result.code === null) {
    setTimeout(() => pollRun(run), document.hidden ? 900 : 110);
    return;
  }
  run.active = false;
  run.failed = !result.stopped && result.code !== 0;
  $('runState').textContent = result.stopped ? 'Stopped' : 'Exit ' + result.code;
  $('runState').classList.toggle('failed', run.failed);
  updateRunControls();
  // Keep a short script's result visible even when motion is disabled.
  run.showResult = !result.stopped;
  setTimeout(() => {
    if (program === run) { run.showResult = false; invalidate(); }
  }, 1200);
  if (run.failed && display.runAnimation && motionEnabled()) pulseBuilding();
  invalidate();
}

function pulseBuilding() {
  const until = performance.now() + Number(display.runSpeed);
  flashEnd = until;
  setTimeout(() => { if (flashEnd === until) invalidate(); }, Number(display.runSpeed) + 20);
}

function approveProgram(path, [root, python]) {
  const dialog = $('runTrust');
  $('trustPath').textContent = path + '\n' + root + '\nPython: ' + python;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener('close',
    () => resolve(dialog.returnValue === 'yes'), {once:true}));
}

async function runSelected() {
  if (launching || editBusy || embedded || data?.is_demo || !selectedBuilding()) return;
  if (camera.mode === 'room' && !editing) {
    await startEdit();
    if (!editing) return;
  }
  if (program?.active) return showConsole();
  if (changedDraft()) {
    editMessage('Save with Ctrl+S before running this file.', true);
    draft.focus();
    return;
  }
  const path = editing?.path ?? selected, revision = data.revision;
  launching = true;
  updateRunControls();
  try {
    let answer = await sendAction('run', {path, revision}, false);
    if (answer?.confirm) {
      if (!await approveProgram(path, answer.confirm) || revision !== data.revision) return;
      answer = await sendAction('run', {path, revision, approve:answer.confirm}, false);
    }
    if (!answer?.id || revision !== data.revision) return;
    program = {path, active:true, request:{revision, id:answer.id}};
    $('programName').textContent = path;
    $('programName').title = answer.python;
    $('runState').textContent = 'Running';
    $('runState').classList.remove('failed');
    $('runOutput').textContent = $('runInput').value = '';
    launching = false;
    updateRunControls();
    showConsole();
    pollRun(program);
    if (display.runAnimation && motionEnabled()) {
      pulseBuilding();
      const timing = {duration:Number(display.runSpeed), easing:'ease-out'};
      consolePanel.animate([
        {clipPath:'inset(49% 0)', boxShadow:'0 0 40px #40fff9'},
        {clipPath:'inset(0)', offset:.45, boxShadow:'inset 0 0 30px #46ffda88'},
        {clipPath:'inset(0)', boxShadow:'inset 0 0 0 transparent'}
      ], timing);
      if (deskWidth) editor.animate([
        {scale:'1'}, {scale:'1.045', boxShadow:'0 0 10px #fff, 0 0 44px #22ffd6, 0 0 72px #935aff'},
        {scale:'1'}
      ], timing);
    }
    invalidate();
  } finally {
    launching = false;
    updateRunControls();
  }
}

$('runFile').onclick = $('runDraft').onclick = runSelected;
$('hideRun').onclick = () => {
  consolePanel.hidden = true;
  (editor.open ? draft : canvas).focus();
};
$('stopRun').onclick = () => sendAction('run_stop', program.request, false);
$('lineForm').onsubmit = async e => {
  e.preventDefault();
  const field = $('runInput'), line = field.value, run = program;
  if (!run?.active) return;
  if (await sendAction('run_input', {...run.request, line}, false) && program === run) {
    if (field.value === line) field.value = '';
    field.focus();
  }
};
window.addEventListener('keydown', e => {
  if (e.key !== 'F5' || e.ctrlKey || e.altKey || e.metaKey || embedded || data?.is_demo) return;
  e.preventDefault();
  if (!editor.open && e.target.closest('input,select,textarea')) return;
  if (e.repeat || document.querySelector('dialog[open]:not(#editor)')) return;
  runSelected();
}, true);
