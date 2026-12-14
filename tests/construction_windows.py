"""End-to-end construction and external changes with IDE discovery disabled."""
import os
from pathlib import Path
import sys
import tempfile
from resource_usage import W, native

os.environ["CODE_CITY_NO_IDE"] = "1"
with tempfile.TemporaryDirectory() as temp:
    project = Path(temp) / "First city Δ"
    district = project / "East بغداد"
    district.mkdir(parents=True)
    seed = project / "seed.py"
    seed.touch()
    with native(W.parent, project, Path(temp) / "profile") as (b, proc):
        js, wait = b.js, b.wait
        assert js('!data.linked && $("jump").hidden && !$("newBuilding").hidden')
        seed.unlink()
        wait('!city.length && !$("empty").hidden')
        b.size(850, 560)
        js('$("empty").querySelector("button").click()')
        wait('buildingDialog.open && !$("buildFile").disabled')
        assert js('document.querySelector("header").scrollWidth<=innerWidth')
        js('$("destination").selectedIndex=1; $("newName").value="hello world"')
        if len(sys.argv) > 1:
            b.shot(Path(sys.argv[1]) / "construction.png")
        js('$("buildFile").click()')
        wait('editor.open && camera.mode==="room" && document.activeElement===draft')
        created = district / "hello world.py"
        assert created.read_bytes() == b""
        assert js('selected==="East بغداد/hello world.py" && draft.value===""')
        b.size(1380, 850)
        code = "class Test:\n    async def greet(self):\n        return 42\n\ndef main():\n    pass\n"
        b.call("Input.insertText", text=code)
        js('$("saveCode").click()')
        wait('selectedBuilding().f.rooms.length===3 && editing.baseline===draft.value')
        assert created.read_text() == code
        js('$("doneEdit").click()')
        wait('!editor.open')
        js('reset();invalidate();$("newBuilding").click()')
        wait('buildingDialog.open && !$("buildFile").disabled')
        js('$("newName").value="hello world.py";$("buildFile").click()')
        wait('$("constructionStatus").textContent.includes("already exists")')
        assert created.read_text() == code
        js('$("cancelBuilding").click(); openSelectedLine()')
        wait('editor.open && draft.value.includes("return 42")')
        js('$("doneEdit").click()')
        wait('!editor.open')
        seed.touch()
        wait('city.length===2 && !dirty')
        js('window.originalGeometry=updateMeshes; window.calls=[];updateMeshes=(edits)=>{calls.push(edits?.length||0);originalGeometry(edits)}')
        created.write_text("def one():\n    pass\n")
        wait('selectedBuilding().f.rooms.length===2 && !dirty')
        assert js('calls.includes(1) && !calls.includes(0)'), js('calls')
        created.write_text("def broken(:\n")
        wait('selectedBuilding().f.level==="error"')
        created.write_text("class Empty:\n    pass\n")
        wait('selectedBuilding().f.level==="ok" && selectedBuilding().f.rooms[1]?.kind==="class"')
        renamed = district / "renamed.py"
        created.rename(renamed)
        wait('selected.endsWith("/renamed.py") && !dirty')
        renamed.unlink()
        wait('city.length===1 && selected==="seed.py"')
print("Standalone creation, save, duplicate, jump, partial update, repair, rename, delete and clean exit passed")
