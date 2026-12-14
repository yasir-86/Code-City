# Code City changes

## 1.1

- Run saved Python files from buildings or the laptop with F5, input and Stop.
- Added optional launch effects, static running lights and a project trust prompt.
- Lowered the Ride camera and added visible traffic around all four block edges.

## 1.0

First public release · Made by Codex as a fun project · 14 December 2026

Version 1.0 starts public numbering. The earlier personal builds, including 1.2, used a separate development sequence. Preferences and default folders remain compatible. Extract into a new directory to keep an older copy available.

## Features

- Explore a local Python workspace through 35 kinds of buildings, six interface themes, three architectural styles, interactive rooms, day and night lighting, traffic, rain and snow.
- Create Python files, edit the originals from a laptop or the expanded editor, compare external changes and navigate diagnostics. PyCharm jumps and exported reports are optional.
- Use the standalone HTML demo without a Python installation. The Windows Complete package includes its own CPython runtime.

## Fixes and resource use

- Centered the seated camera on the laptop, including its screen, hover detection and editing targets. Switching architecture now updates the laptop style label. The file tree and status bar agree about class-only floors.
- Paused background animation behind the expanded editor and arcade. Restoring a view or changing data still triggers a redraw. Eliminated repeated uniform lookups and redundant canvas storage allocations on unchanged resizes.
- Reused identical sign lettering and allocated only the rows in use. The 54-file fixture used a 2048 × 128 RGBA sign sheet instead of 2048 × 2048, or 1 MiB instead of 16 MiB before driver overhead. This measures texture capacity, separate from process RAM.
- Reduced unnecessary work when editing large files, drawing diagnostics for tall buildings and counting building types. Separated laptop projection and sign rendering into their own modules.
- Added package checks that reject unlisted Python sources in the embedded demo. Added Windows CI and native tests for alignment, animation suspension, graphics resource use and WebGL context recovery.

## Windows measurements

| Metric | Personal build 1.2 | Public candidate 1.0 |
| --- | ---: | ---: |
| Monitor offset from city center, 1440 × 880 | 70.2 px left | 0 px |
| Expanded editor, background draws/s | 9.2 | 0 |
| Expanded editor, machine CPU | 0.227% | 0.114% |
| Expanded editor, private memory | 188.9 MiB | 188.1 MiB |
| Inside, machine CPU / private memory | 0.292% / 186.2 MiB | 0.276% / 185.4 MiB |
| 16 files, launch | 2.028 s | 1.956 s |
| 16 files, initial / repeated scan | 11.73 / 0.40 ms | 11.26 / 0.40 ms |
| 250 files, launch | 1.933 s | 1.923 s |
| 250 files, initial / repeated scan | 165.72 / 3.54 ms | 172.77 / 3.67 ms |
| 250 files, idle CPU / private memory | 0.179% / 204.9 MiB | 0.260% / 204.8 MiB |
| 250 files, Ride CPU / private memory | 1.201% / 205.3 MiB | 0.925% / 204.4 MiB |
| 250 files, idle / Ride scene draws/s | 9.1 / 60.1 | 9.2 / 60.1 |

Measurements used the extracted Windows x64 Complete executable with CPython 3.14.11 and WebView2 158 on a Ryzen 5 7600 with 12 logical CPUs and RTX 4070 SUPER. The 54-file room test used a disposable copy of Nightline. The indexing fixtures used 16 functions per file. The 250-file resource run used Balanced at 1520 × 910. Each launch used a fresh profile.

One launch per fixture and version, timed to usable city and source. Scan values are medians across five new project instances and repeat scans with warm filesystem caches. Each resource state settled for two seconds, then ran for eight. Private memory is the median of nine samples of the Python and WebView process tree. CPU is process time divided by elapsed time and logical CPU count. Draw counts measure submitted scene frames. These short samples show variation, including higher idle CPU and slower large-project indexing in this run. They do not establish a universal speedup.

See [Contributing](CONTRIBUTING.md) for repeatable tests. Current distribution limits include an unsigned Windows launcher, system WebView2 and WebGL2 requirements, and no live unsaved IDE diagnostics. Testing used one PC. Picker responses and PyCharm calls in the automated browser tests were simulated.
