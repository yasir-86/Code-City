# v0.3 baseline

Tested an untouched copy from the supplied Windows folder before editing. All five unittest cases passed on Python 3.14.1. Start Code City.cmd showed six files in the native window in 1.08 s with the existing dependency cache. Closing it stopped the server.

* Start Code City.cmd chooses Python. desktop.py prepares pywebview from bundled wheels using pip and falls back to an app-mode browser. First launch depends on pip and silently falls back on setup failure.
* code_city.py serves a tokenized localhost URL, walks folders and caches parser results by size and time. Every model request still walks, resolves and serializes everything. The four-second poll can miss short edits. No project ignores. Syntax recovery guesses rooms with a regex. Class-only files are hard to find.
* ide_link.py handles launcher discovery and argument lists plus XML/SARIF. Several diagnostics on the same line can lose their source. A deleted file drops out of the stale count.
* city.html has two permanent side panels and a CPU Canvas painter. Short, flat-lit stacks sit on a sparse grid. Street mode is a low orbit. Changing group sizes can shift every block. Pointer hits use sorted polygons. On 250 files with 4,000 functions, median panning frame interval was 49 ms, p95 63 ms. The 600-file fixture hit the 250-file cap.

Keep the server, native shell, report support and read-only model. Use a depth buffer and shared GPU geometry for the skyline. Measure the same fixtures again after the change.
