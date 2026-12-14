# Contributing to Code City

Start with [the architecture](ARCHITECTURE.md). Work in a copy or a branch and use generated examples. Please keep personal repositories, inspection reports, absolute user paths and screenshots of private code out of changes.

## Run locally

Use 64-bit Python 3.11–3.14 on Windows. Include Tk for system-Python folder pickers. From the project root run the browser entry point with a disposable project.

```powershell
$project = Join-Path $env:TEMP ("City-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $project
python -B code_city.py "$project"
```

Choose **New .py**, create a file and save a function. The browser server prints a private session URL. Stop it with Ctrl+C. For the desktop shell, run `python -B code_city.py --desktop "$project"`. Use `$env:CODE_CITY_NO_IDE = '1'` in a test terminal to disable PyCharm discovery for that process. Close that terminal when finished.

The JS and CSS are embedded when the server starts. Restart the process to see edits. Regenerate the HTML preview with the build script. The distributed app uses local assets only. No Node or bundler is needed.

## Change one system at a time

- **UI theme** — Add a choice to `display.json`, preserving existing stored values. Add an override file in `web/themes/`, then reference it in the style block in `city.html`. Scope the surface and editor colors to `body[data-theme=Name]` and the settings swatch to `[data-theme=Name]>.sample`. Check accent contrast, narrow screens, code selection, dialogs, focus outlines and the laptop. Default uses the shared styles.
- **Building** — Keep existing IDs and crest indices stable in `web/buildings/catalog.js`. Register the size band and the shape, check the roof bound, provide a demo fixture and update the landmark count tests. Coordinates in `landmark.js` face the near avenue. Preserve normalized wall height and picking IDs. A height-only edit must emit the same vertex count, or it needs a new mesh allocation. Test every architecture and the minimap.
- **Display setting** — Add its choices to `display.json` and the appropriate sheet in `web/ui/settings.js`. Settle on a backwards-compatible default. Invalidate only the affected view or buffer. Test reset and reopening an older profile.
- **Python diagnostic** — Work in `python_index.py`. Add a tiny source example and a clean counterpart to unit tests. Include the exact line, severity and source. Never import, run or evaluate project code. Keep warnings local to the smallest defensible room.
- **File operations** — Keep scope checks in Python. Validate the project revision, directory or indexed path and link boundaries at the point of use. Test excluded folders, Windows device names, Unicode, cancellation and conflicts. Render paths and source as text.
- **New file in the app** — Add its exact relative path to `release-files.txt`. This intentionally prevents local files from entering release archives. Add new JS or CSS to the ordered template too.

## Check a change

Run `python -B -m unittest discover -s tests` first. The Windows tests use Microsoft Edge, WebView2, a visible desktop, and the optional Python packages `websocket-client` and `psutil`. Run them sequentially. They open disposable browser profiles and fixture windows.

| Check | What it covers |
| --- | --- |
| tests/ui_smoke.py | Browser input, diagnostics, reports, source viewer, project changes and simulated IDE calls |
| tests/construction_windows.py | Empty project, construction, save, duplicate, local editor, rename and deletion |
| tests/editor_windows.py | Native editor, conflict handling, startup folder and bundled runtime |
| tests/styles_windows.py and tests/rooms_windows.py | Architecture, roofs, picking, laptop and arcade |
| tests/sky_windows.py and tests/weather_windows.py | Clock, light, weather pacing and reduced motion |
| tests/offline_windows.py | Offline file and theme styles. Optional argument is a previous extracted release folder |
| tests/render_windows.py | Native centering, duplicate GPU work, editor pause, resume and WebGL recovery |
| tests/room_bench.py | Pass a Complete app folder to measure Inside and expanded editor use |
| tests/release_bench.py | Pass a Complete app folder to measure indexing, native launch, memory, CPU and draws. Pass two folders for three alternating launch rounds |

Run GUI tests from the extracted build to catch missing assets. Example command from the inner Code City folder is `python -B -X utf8 tests/construction_windows.py`. Keep the test window visible. Run performance tests with the same power mode, fixture, graphics preset and runtime.

## Automated checks

The Windows workflow in `.github/workflows/windows.yml` runs the unit tests, compiles the launcher and checks the source and small Windows archives on pushes and pull requests. Its runner uses Python 3.12. Native UI tests still require a visible Windows desktop. Avoid checking personal paths or project files into the demo. The build refuses a demo inventory that differs from the manifest.

## Release checklist

1. Update the version in `build.py`, `Launcher.cs`, `desktop.py`, `city.html`, the launch notes, README, workflow archive names and changelog. Review the release manifest and dependency checksums.
2. Follow the [build steps](README.md#build-and-verify) from clean source. Keep output outside the source directory. Extract the ZIP into a new path containing spaces and Unicode. Check folder selection, creation, save and close on Windows.
3. Test the smallest window, no IDE, reduced motion, a linked IDE if available, and the offline demo. Include test scope and performance observations with your change.
4. Before a public release, confirm distribution permissions and third-party notices, review the repository contents for private material, and decide whether to sign the Windows launcher. The source package includes offline wheels. Treat them as third-party binaries.
