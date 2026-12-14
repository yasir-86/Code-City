# Code City 1.0 for Windows

**Made by Codex as a fun project.** What would your Python project look like as a neon city? Each building maps to a real Python file. Folders become districts and functions and methods become floors. No IDE, project metadata or account is required. Explore Nightline, open a project or choose individual .py files. The city, file browser and editor work offline without a subscription. The demo deliberately includes one mutable default and one syntax error.

[Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Changes and measurements](CHANGELOG.md)

![Python project skyline in Code City](docs/skyline.png)

## Quick start

Download [Complete Windows x64](https://github.com/yasir-86/Code-City/releases/download/v1.0/Code-City-v1.0-Complete-Windows-x64.zip) or browse [all v1.0 downloads, including source](https://github.com/yasir-86/Code-City/releases/tag/v1.0). Extract it, run **Code City.exe**, and use **Open project**. If you have the repository source, see [Build and verify](#build-and-verify) or run the browser version from the project root with Python and Tk.

    python -B code_city.py

## Launch

Use Windows 10 or 11 x64 with WebView2 and WebGL2 for the desktop experience. Choose **Complete** if you want the included Python runtime. **Source** is for development and requires a build to produce the executable.

1. Extract **the entire ZIP** into its own folder. Older releases can stay in their own folders.
2. Double-click **Code City.exe**. The unsigned launcher in the Complete x64 package uses its own Python 3.14.11 and Windows file choosers. The small edition uses your installed 64-bit CPython 3.11–3.14 with Tk. Both work with the system WebView2 runtime. **Start Code City.cmd** remains available as an alternative. The first run verifies and unpacks the included wheels into %LOCALAPPDATA%\Code City\v04. No pip, administrator rights or network connection required.
3. Choose **Open project** or **Open .py**. You can also drop one project folder or Python files from the same directory onto Code City.exe. The workspace name opens your recent list. The sliders button opens settings and report tools.

If the native shell fails, Code City tries Edge or Chrome app mode. **Launch Code City.cmd** uses your default browser with Python 3.10+. Close the tab to stop that server, or press Ctrl+C in its console. After an unexpected browser crash the server expires after about four minutes without contact. Desktop mode stops when the window closes. **Preview Demo.html** is a standalone offline demo with no folder or IDE access. The city needs WebGL2. Search and source navigation remain usable without it.

## Choose your startup folder

On first launch, select **Choose default folder** in the demo or in the workspace menu. This opens the chosen project and remembers it on this PC. **Use as default** pins an open folder. Settings → Project lets you replace it or return to the demo. Opening other projects and dropping files on the launcher temporarily overrides the choice. If the folder disappears the demo opens with a notice. The setting lives in %LOCALAPPDATA%\Code City\v08\startup.json.

## Build your first Python file

1. Choose **Open project** and select any project directory, including an empty one. A directory of scripts works as well as a PyCharm or VS Code project.
2. Click **＋ New .py** in the toolbar, the **＋** on narrow screens, or the invitation in an empty city. **Ctrl+N** also works from the desktop city when the host allows it. Some browsers reserve that shortcut.
3. Choose an existing project folder. The selected building's folder is suggested first. Enter a filename such as `lights.py` or `lights` and choose **Build & edit**. A new empty file appears on disk immediately. Existing files cannot be overwritten by creation. Canceling before you build leaves the project unchanged.
4. Type a function on the laptop and press **Ctrl+S**. **Done** returns to the room. Choose **Skyline** to see the building. Closing without saving a draft leaves the new empty file in place.

Only folders included by the scanner are available. Create new directories in Explorer, then reopen the dialog. If you used **Open .py** to load individual files, use **Open project** before building. The demo and app directory are protected. External saves, additions, moves and removals appear automatically while the app is visible. Code City reads source without executing it.

## Edit a real file

1. Open a Python project or one or more .py files. Select a building and a room or line. Choose **Inside** and click a line on the laptop to edit it. You can also use **Edit** or **Ctrl+E**. The title shows the destination. The bundled demo, app files and offline preview are read-only.
2. Use **Tab** and **Shift+Tab** for indentation. Enter keeps indentation and adds one level after a colon. Choose tabs or two or four spaces below the editor. Ctrl+F finds exact text or a line such as :42. F3 and Shift+F3 repeat the search. Ctrl+Z and Ctrl+Y use the browser's editing history.
3. **Ctrl+S** or **Save** writes the original file. The city and diagnostics follow saved content. Syntax errors are allowed. Done or Escape closes the editor with a discard prompt for unsaved changes. Drafts are in memory only.

Save pending edits in other programs first. Code City cannot see unsaved buffers in another program. If another editor saved to disk, use **Compare disk** to see the versions side by side. Copy your changes before **Reload**. There is no automatic merge or permanent backup. Keep important projects under version control.

The server checks the active project, file identity, last write time and content hash. It flushes a temporary sibling file before replacing the original. Avoid simultaneous saves from two programs. A writer racing the final check and replacement can still conflict. Links, read-only files, hard links, unsupported encoding changes and saves over 400,000 bytes are refused. Uniform line endings and Python encodings are preserved. Mixed endings are reapplied by line position. Syntax coloring is approximate. Bidirectional text uses native rendering.

## Make it yours

Open the sliders at the top right. Settings apply immediately. **Reset tab** restores just the visible display section. Project files stay untouched.

* **Interface** starts in Pixel on fresh profiles and offers Default, Pixel, Glass, Terminal, Copper and Paper. Set an accent and source font size, choose which map and label overlays to show, or enable an FPS counter in the footer. Glass draws the city behind the inspector and blurs it. Other styles leave more of the graphics budget for the city.
* **Graphics → Building style** changes the 3D architecture independently of the interface theme and quality preset. Neon is the original default. Pixel uses fine window mosaics, narrow terraces and a different rooftop sprite for every landmark. Art Deco adds fluted windows, brass trim, gilded sunbursts, twin peaks and spires. Each style preserves the 35 landmark types, lot positions and room mapping. Changing style rebuilds the building meshes in place.
* **Graphics** also controls FPS caps, render scale, neon glow, background depth, street detail, traffic and motion. Display follows the screen refresh rate. Auto uses the screen scale up to 1.25× and 3 million pixels. Manual percentages refer to the viewport in CSS pixels with a 5 million pixel ceiling. The counter shows rendered frames per second, including weather and the actual canvas resolution. It may read 0 when a static scene needs no redraw.
* **City** adjusts district lights, sky, building height, lit windows and ride speed. Try Pixel with Candy and Dusk, or Glass with Lagoon and Aurora. Warnings and errors retain their diagnostic colors.
* **Project** contains refresh, PyCharm and report controls. Click the project or PyCharm status at the bottom for direct access.

| Graphics preset | FPS cap | Idle FPS | Scale | Glow | Background / streets | Traffic |
|---|---:|---:|---|---|---|---|
| Saver | 30 | 0 | 75% | Off | Near | Off |
| Balanced (default) | 60 | 10 | Auto | Normal | Full | On |
| Ultra | 120 | 15 | 125% | Bright | Full | On |

Expanded editing and the arcade pause background animation until you return. With motion enabled and nonzero Idle FPS, rain and snow follow Max FPS when the camera stops. The renderer reuses the last city image between idle updates. Idle FPS 0 pauses both layers while stationary. Motion off and Windows reduced motion keep weather static.

While coding, use Saver or set Idle FPS to 0. File updates, input and Ride can still draw. Reduced motion takes precedence over all presets. On a large project, lower render scale and street detail first. Every project file stays mapped within the indexing limits.

The Windows app saves display preferences in %LOCALAPPDATA%\Code City\v07\display.json. The offline HTML uses separate browser storage where supported. Preferences are per user across projects.

## Sky and weather

Click the weather label at the bottom of the city, or open the sliders → City. Available choices are Midnight, Pre-dawn, Dawn, Sunrise, Morning, Noon, Afternoon, Golden hour, Sunset, Dusk, Blue hour, Late night, Aurora and Deep space.

* **Follow local time** uses the Windows clock and blends through the first 12 skies minute by minute. Turn it off to return to the last manual sky. Sunrise is centered around 06:30 and sunset around 18:15 year-round. This stylized cycle works offline without a location or forecast.
* **Match buildings to sky** is on by default. It changes facade reflections, roof light, atmospheric haze, roads and glow. Switch it off to keep the night lighting. Weather effects still appear. Warning and error colors remain distinct.
* **Weather** can lock to Clear, Rain or Snow. Random makes a new offline choice every 15 minutes with probabilities of 50%, 30% and 20% respectively. Adjacent intervals can match. Auto selects Random when following the clock and Clear otherwise. Motion off freezes precipitation. Inside keeps the desk and monitor dry.

## Inside and Ride

![A centered laptop and arcade in a Pixel room](docs/inside.png)

Select a room, then choose **Inside** or press **I** on the city. The window overlooks the avenue from that floor. Click **Window** for a better view, then **Desk** to look back. The laptop uses the same editor, theme and line numbers in preview and edit modes. Turn left or right to see the paneled walls and shelves. On a real project, click a line to type directly on the laptop, or click **Edit Code** to start on the selected line. The editor contains the full file. **Expand** gives you more space. Small windows expand automatically. **Ctrl+S** saves to the original file. **Done** returns to the desk. In the read-only demo, clicking a line selects it. Use Page Up and Page Down to move through longer functions. The source pane still has the entire file. Select the module to see top-level code.

The interior follows **Settings → Graphics → Building style**, independently of the interface theme. Switch styles while inside to keep the same file and floor. The little plaque beside the laptop shows the building emblem.

| Building style | Inside |
|---|---|
| Neon | A holographic skyline with a floor marker, hanging lights, a backlit keyboard and a succulent |
| Pixel | A playable arcade cabinet, pixel cactus, colored keycaps and block lamps |
| Art Deco | A brass clock showing the computer’s local time, green glass lamp, books and a typewriter keyboard |

In a **Pixel** room, click the cabinet or press **G** with the city focused to play **Volt Drift**. Use arrow keys, WASD or the four buttons. The robot slides until it hits a wall. Collect every gold cell, then choose **Next level**. Press **Z** to undo, **R** to reset the current board or **Esc** to return to the same desk. The five puzzles work offline, including in the read-only demo. Progress lasts until you close the app. The clock and hologram are decorative.

Choose **Ride** or press **R** for a street tour around the selected block. Use Space to pause or resume, W/S to advance or reverse, and drag to look around. Choosing another file starts its route. Reduced motion keeps the ride manual.

In both views, the on-screen arrows or bracket keys move between rooms or street corners. Escape from the canvas or **Exit** returns to the skyline.

## Find a design

Open **Files** and use **All building types** to filter the current project. Search also matches design names. The Nightline demo has all 35. Use the design filter in Files to visit individual examples. Focusing a file frames its rooftop and temporarily hides lots blocking the view.

| Size | Designs |
|---|---|
| Up to 32 lines and two functions | Gas station, pixel arcade, ramen bar, cinema, record shop, donut diner, piano lounge, flower kiosk, surf shack, retro motel, bike shop, rocket laundromat |
| Intermediate | Botanical dome, clock house, TV studio, power plant, pagoda, lighthouse, observation wheel, waterworks, grand library, radio dish, terrace garden, cathedral, airship terminal |
| At least 150 lines or eight functions | Skybridge twins, helix tower, portal tower, orbital tower, solar sail, crystal shard, crown spire, sky turbine, lantern stacks, infinity arch |

File paths determine a stable design within each band. Crossing a size threshold changes the architecture but keeps the lot. Some demo paths have fixed examples within their size band.

## Work with files

* **Ctrl+Shift+O** opens a project. **Ctrl+O** chooses Python files. Ctrl-click or Shift-click in the picker to choose several from one folder. A single file already in the current map gets focused. A separate file selection reads only those paths and tracks saves without searching neighboring folders.
* **Files** or **Ctrl+B** opens the file list grouped by folder. Filter by path, then press Enter to visit the first match. For classes or symbols use the main search box.
* Drag the divider or select **Expand** for a large, read-only source view. In narrow windows it fills the workspace. **Split** brings the city back. Use the room list or the dropdown to switch symbols.
* Click a line number to select a source line. **Ctrl+F** or the magnifier finds text in the current file. Type a line number such as `:240` and press Enter to go there. Enter and Shift+Enter cycle through matching lines. Use the copy icon to copy the whole file. Selection across distant lines is limited in large files because the viewer only renders nearby rows.
* The bright buildings are project files. The surrounding neighborhoods extend their avenues into the skyline. Only the project buildings respond to clicks.

## Explore

| Control | Action |
|---|---|
| Click a floor, or choose a room | Select its symbol, source and diagnostics |
| Search or / from the city | Match paths, classes and qualified names. Up/Down then Enter focuses a result |
| Error and warning counters | Browse issues and focus an exact line |
| Enter on a room or the canvas | Edit the selected line locally or jump to PyCharm if linked |
| Drag or Left/Right | Reversed horizontal rotation. Up/Down tilts |
| Shift+drag, middle-drag or WASD | Pan or move along the street |
| Scroll or + / − | Zoom |
| 0 or reset | Restore skyline |
| Street, Overhead, Focus or minimap | View the selected avenue, look down, center a tower or focus a location |

Camera keys apply to the canvas. Escape closes menus. Turn off Motion in Graphics or use Windows reduced motion for static warnings and fire. Saver lowers resolution and stops animation on idle. The default caps render scale at 1.25× and 3 million pixels.

## Optional PyCharm integration

Local checks include Python syntax errors, mutable defaults and bare except clauses. They require no IDE. Code City looks for PyCharm automatically. To skip discovery for a session, launch with the environment variable `CODE_CITY_NO_IDE=1`. The Edit button always uses the integrated editor. If necessary open Settings → Project and select **Choose PyCharm launcher** and locate bin\pycharm64.exe. Jump requests use separate executable, --line, number and absolute file arguments. Search results use declaration lines. Selecting a room with issues defaults to its first diagnostic. Click a finding to choose another line.

Export XML or SARIF from PyCharm inspections. In Settings → Project choose **Import XML / SARIF snapshot** or **Watch an exported report**. Overwrite a watched file to refresh it. Editing or deleting mapped source marks its imported findings stale and removes them from current issues. A fresh import or re-export resets the snapshot. Export after saving. Code City cannot know about edits made between an earlier export and its first import.

Unsaved PyCharm diagnostics are outside this release. There is no live plugin or diagnostic bridge.

## Scope and limits

* The Python parser and local checks read selected roots without running project code. A session with a random private URL binds to 127.0.0.1. Keep its URL private. There are no remote assets, uploads or telemetry in the app. Recent paths and the IDE location are stored in %LOCALAPPDATA%\Code City\v05. Earlier preferences can seed the first run. The verified runtime cache is shared with v0.4.
* Saved files are checked about every 1.1 seconds while visible. The server coalesces changes for 120 ms and caches by file metadata. A replacement preserving size and modification time may require reopening the folder. Simple single-line syntax failures can recover a room. Ambiguous failures stay at building level.
* Each folder gets one or more six-lot blocks. Placements persist within a session. Moving a file to another district or reopening after structural changes can change its lot. Dark horizon shapes, signs, cars and plazas are inert. A logarithmic height curve caps massive files. Up to 48 levels display at once, including the selected room and prioritized diagnostics. All rooms remain in the inspector.
* Scan limits are 1,200 Python files and 400,000 bytes per file. The footer and settings show exclusions. Hidden folders, environments, common build outputs, caches, links and junctions are skipped. Nested .gitignore and .codecityignore support common globs, ** and ! rules. This is a subset of Git semantics. Excluded directories are pruned. Choose the actual folder directly. Read errors on ignore files exclude that directory.
* Reports support up to 30 files, 5 MB each, 8.5 MB combined in the UI, and 4,000 findings. Watch takes one file. Some nonstandard report paths may remain unmapped.

## Build and verify

Source, demo, checksums and wheels are included. Run from the extracted Code City folder. The build regenerates Preview Demo.html and writes small Windows and source ZIPs to the named output directory. The command below compiles Launcher.cs with the Windows .NET Framework 4.x C# compiler. Omit --compile to reuse a previously built executable. The freshly compiled binary can differ in build metadata.

    py -3 -B -m unittest discover -s tests
    py -3 -B build.py ..\release --compile

For the Complete edition obtain the [official Windows x64 embeddable ZIP](https://www.python.org/downloads/release/python-31411/) and use the following command. The build checks the release SHA-256, includes the runtime license, and adds only the app directory to python314._pth. The original bitmap font is included. Recreating that font with pixel_font.py optionally requires fontTools.

    py -3 -B build_portable.py ..\release ..\python-3.14.11-embed-amd64.zip

Optional developer checks use Edge, Python with websocket-client and psutil, and disposable fixtures. These two packages are unnecessary for users.

    python -B tests\ui_smoke.py
    python -B tests\editor_windows.py
    python -B tests\sky_windows.py
    python -B tests\styles_windows.py
    python -B tests\weather_windows.py
    python -B tests\rooms_windows.py
    python -B tests\construction_windows.py
    python -B tests\offline_windows.py
    python -B tests\render_windows.py
    python -B tests\room_bench.py "."
    python -B tests\release_bench.py "."

The benchmark expects the Complete edition. See [CONTRIBUTING.md](CONTRIBUTING.md) for instructions and [CHANGELOG.md](CHANGELOG.md) for results.

## Sharing

For Windows users, share the Complete ZIP. Each person gets separate preferences and chooses a workspace on their own computer. The source ZIP includes offline dependencies and omits the compiled launcher, preview and embedded runtime. No user projects or profile data are required. The Windows launcher is unsigned. No project-wide license has been selected. Third-party components retain their own licenses.
