"""Create one empty source in a directory admitted by the current index."""
from pathlib import Path
import re

from editing import APP
from scanner import LIMIT, is_ignored, is_link

DEVICE = re.compile(r"(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[0-9¹²³])", re.I)


def can_create(project):
    return not project.only and not project.root.is_relative_to(APP)


def python_name(value):
    if not isinstance(value, str) or not value or value.startswith("."):
        raise ValueError("Enter a Python filename, for example hello.py.")
    stem = value[:-3] if value.lower().endswith(".py") else value
    if (not stem or stem.strip() != stem or stem.endswith(".")
            or re.search(r'[<>:"/\\|?*\x00-\x1f\ud800-\udfff]', stem)
            or DEVICE.fullmatch(stem.split(".")[0].rstrip())):
        raise ValueError("Use a valid filename without paths or reserved Windows names.")
    if "." in stem and value == stem:
        raise ValueError("Use the .py extension.")
    name = value if value != stem else stem + ".py"
    if len(name.encode("utf-16-le")) > 510:
        raise ValueError("Choose a shorter filename.")
    return name


def handle_creation(project, body, revision, *, create):
    if type(body.get("revision")) is not int or body["revision"] != revision or not can_create(project):
        raise ValueError("Open a project folder and choose the destination again.")

    # Refresh ignores and empty folders at submission, even if the dialog was left open.
    project.scan()
    root = project.root
    if not create:
        folders = [key for key in project.folders if not (root / key).is_relative_to(APP)]
        if not folders:
            raise ValueError("No accessible project folders. Check permissions and ignore rules.")
        return {"ok": True, "folders": folders}

    folder = body.get("folder")
    if not isinstance(folder, str) or folder not in project.folders:
        raise ValueError("Folder unavailable or excluded. Reopen New building.")
    name = python_name(body.get("filename"))
    rel = f"{folder}/{name}" if folder else name
    if is_ignored(rel, False, project.folders[folder]):
        raise ValueError("This filename is excluded by project ignore rules.")
    if len(project.cache) >= LIMIT:
        raise ValueError(f"Index limit reached. Open a smaller folder (under {LIMIT} files).")

    parent = root / folder
    if (parent.is_relative_to(APP) or not parent.is_relative_to(root)
            or parent.resolve(strict=True) != parent or is_link(root.lstat())):
        raise ValueError("Choose a real folder inside the project.")
    current = root
    for part in Path(folder).parts:
        current /= part
        if is_link(current.lstat()):
            raise ValueError("Links and junctions cannot be destinations.")
    try:
        # Exclusive creation also protects files which are absent from the index.
        with (parent / name).open("xb"):
            pass
    except FileExistsError:
        raise ValueError("That file already exists. Choose a different name.") from None
    except PermissionError:
        raise ValueError("Cannot write here. Check permissions or choose another folder.") from None
    project.scan()
    return {"ok": True, "path": rel}
