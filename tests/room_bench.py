"""Native Windows room baseline. Pass an extracted Complete folder and an optional image path."""
import os
import shutil
import sys
import tempfile
from pathlib import Path

from resource_usage import native, measure

os.environ["CODE_CITY_NO_IDE"] = "1"
app = Path(sys.argv[1]).resolve()
with tempfile.TemporaryDirectory() as tmp:
    project = Path(tmp) / "Nightline"
    shutil.copytree(app / "demo", project)
    with native(app, project, Path(tmp) / "profile") as (browser, process):
        js, wait = browser.js, browser.wait
        browser.size(1440, 880)
        js('applyDisplay({...presets.Balanced,weather:"Clear",sky:"Blue hour"});'
           '(typeof selectRoom==="function" ? selectRoom : select)(plots.get("tools/clock.py"),1);$("room").click()')
        wait('!dirty && !!sourceKey && !writing && editor.inert')
        print('Screen center, viewport center, vertices', js("""(()=>{
          const rect=editor.getBoundingClientRect();
          return [rect.left+rect.width/2,width/2,total]
        })()"""))
        if len(sys.argv) > 2:
            browser.shot(sys.argv[2])
        measure(browser, process, 'Inside')
        js('$("edit").click()')
        wait('editor.open && !editBusy && deskWidth>0 && !dirty')
        js('$("expandEdit").click()')
        wait('editing.expanded && !dirty')
        measure(browser, process, 'Expanded')
        js('$("doneEdit").click()')
        wait('!editor.open && !dirty')
