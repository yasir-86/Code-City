# How Code City works

Code City runs one Python session per window, with a local HTML and WebGL2 client. There is no project database or IDE process requirement. The app opens only the demo, an explicitly selected workspace or a previously pinned startup directory. Project metadata and drafts live in memory.

## From launch to a visible city

1. On Windows, `Launcher.cs` selects an embedded interpreter if present, otherwise a supported local Python. It also provides native pickers for the Complete edition. `code_city.py` handles command-line arguments and creates a `CitySession`. `desktop.py` opens WebView2 or falls back to a browser. `pickers.py` isolates modal dialogs.
2. `local_server.py` binds to IPv4 loopback with a random session path. It checks Host, Origin and JSON requests. GET serves the document and the model. POST delegates named actions to the session. There is no endpoint serving arbitrary paths. The native window owns the server lifetime. Browser mode uses a close beacon and an expiry timer.
3. `city.html` is both the DOM and the ordered asset manifest. The server substitutes local JS, CSS, JSON and font data once. The offline build uses the same template with escaped demo data. Classic scripts share a scope so the file works directly from disk without module loading or a build server. Keep declarations unique. The first script group defines graphics, the last one installs UI handlers and starts the first load.
4. `web/ui/transport.js` serializes model reads and sends the last ETag. `model.js` applies the result, updates the selection and refreshes the inspector. `workspace.js` owns the project tree, source reader and search within a file. `selection.js` owns picking results, rooms and diagnostics. `app.js` wires commands and starts polling.

## Index and updates

`scanner.Project` owns the canonical root, optional file allowlist, folder rules and per-file cache. A traversal skips ignored files, virtual environments, generated folders and reparse points. Explicit file mode never lists siblings. Rules from readable nested ignore files are cached. A folder with unreadable rules is skipped. The scan records eligible empty folders as well as files.

`python_index.py` accepts decoded text, checks compilation, visits the AST and attaches diagnostics to the smallest known enclosing symbol. The compiler output is discarded. Indexing never executes imports or entry points. Room zero represents the module. Methods, async functions, nested functions and classes without direct methods have rooms. Repeated symbols are distinguished by line. Ambiguous syntax failures stay on the building.

The project cache uses relative path and a stamp of modification time, byte length and file identity. A visible client polls every 1.1 seconds by default. A changing scan gets one settling pass. A quiet model request returns 304. For a known preceding ETag in the same project and report revision, the server sends the new path order and only changed file records. Missing paths disappear. An unknown ETag gets the complete model. Selection follows a path or, for a rename, the previous file identity when available.

`limits.json` supplies indexing bounds and poll timing. `display.json` supplies allowed preference values to Python and JavaScript. `preferences.py` retains the historical per-user paths and writes via temporary siblings. The first choice is normally the display default, with Pixel explicitly selected for a new profile in `web/ui/settings.js`.

## Editing and construction

- Project-changing actions and writes use the session lock. Modal picker waits occur outside that lock. Every project switch changes the revision and clears the active draft and report.
- `web/ui/construction.js` requests folders and submits one filename and a project-relative directory key. `creation.py` rescans before accepting the key. It validates the revision, filename, root, links, ignore rules and file limit, then opens the path in exclusive binary creation mode. Creation writes an empty file immediately. The client waits for the index, selects the lot, enters the room if WebGL is available and opens the normal editor.
- `web/ui/draft.js` provides the shared screen and editor presentation. `editor.js` owns commands, save, compare, reload and discard. `editing.Draft` validates the active token, indexed path, file identity, content and encoding. Saving flushes a temporary sibling and replaces the original. External changes leave the draft available for comparison.
- `ide_link.py` discovers and launches optional PyCharm executables using separate arguments. `reports.py` parses XML and SARIF snapshots. The session associates findings with indexed stamps and counts stale findings separately. Local parser diagnostics work without any report.

## Program execution

The inspector and editor share one console in web/ui/runner.js. Run sends a revision and indexed path. runner.py reuses editing.snapshot validation, checks the current draft and asks for project and interpreter approval. Only the server chooses the executable. A separate process receives line input through a bounded queue. A reader drains both output streams even when the console is hidden. A Windows job closes the child tree on Stop or shutdown. The client polls only during runs. The renderer resolves the running path against current lots and sends its ID and effect phase as uniforms without rebuilding meshes.

## World and graphics

| Folder under web | Responsibility |
| --- | --- |
| city | Stable six-lot blocks, camera projection, pointer and keyboard input, Inside and Ride |
| buildings | Landmark IDs, height categories, local mesh helpers, shop details, towers, Pixel and Art Deco variants |
| render | GLSL shaders, WebGL resources, mesh generation, picking, minimap, frame scheduling |
| interior | Room art, furniture, computer and arcade |
| environment | Sky presets, lighting, local time and weather |
| styles and themes | Shared component CSS and one override sheet per optional UI theme |

Paths seed lots and shapes. Room count and source size choose a bounded height. Layout reuses unchanged file objects after a delta. When vertex counts are stable, changed towers rewrite their own GPU ranges using `bufferSubData`. A new type, lot count, picking order or architecture can require a full mesh rebuild. A room light or severity update uses the light texture. Decorative geometry has pick ID zero. Up to 48 visual bands map to real rooms and the inspector retains the full list.

The laptop is defined in `web/interior/laptop.js`. The local screen center, size and depth are shared by the 3D monitor, the DOM transform and hit testing. The room mesh translates by the negative monitor center on X. When the editable laptop opens, its Y translation also centers the panel. Keep these transforms together when changing furniture.

`web/render/signs.js` stores each unique label once per mesh build. The shader normalizes the vertical coordinate by the actual number of texture rows. Height-only changes reuse the existing slots. `web/render/webgl.js` caches uniform locations by program and refreshes them after context restoration.

The frame scheduler pauses when hidden and limits idle work. Expanded editing and the arcade suspend automatic frames while preserving explicit redraws and file checks. Moving weather can composite over a cached city image at a higher rate. Preserve that distinction when profiling. See [CONTRIBUTING.md](CONTRIBUTING.md) for extension and test instructions.
