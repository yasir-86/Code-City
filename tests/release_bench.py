"""Run against a freshly extracted Complete release. Use a visible desktop."""
import subprocess
import sys
import tempfile
from pathlib import Path
from resource_usage import native, measure, threads

INDEX = """
import sys, statistics, time
from pathlib import Path
from scanner import Project
cold, warm = [], []
for _ in range(5):
    p = Project(Path(sys.argv[1]), previews=False)
    a = time.perf_counter()
    rows = p.scan()['files']
    b = time.perf_counter()
    p.scan()
    cold.append((b-a)*1000)
    warm.append((time.perf_counter()-b)*1000)
print(len(rows), 'files, cold/warm median ms', round(statistics.median(cold),2), round(statistics.median(warm),2))
"""

def run(app, launch_only=False):
    print(threads, 'threads. Process count, private MiB, summed RSS MiB, total CPU %')
    for size in (16, 250):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp) / 'Fixture Δ'
            for i in range(size):
                path = project / f'pkg{i//16:02d}' / f'tower{i:03d}.py'
                path.parent.mkdir(exist_ok=True, parents=True)
                path.write_text(''.join(f'def room{j}(x):\n    return x + {j}\n\n' for j in range(16)))
            subprocess.run([app/'runtime/python.exe','-B','-c',INDEX,project],cwd=app,check=True)
            with native(app,project,Path(tmp)/'profile') as (browser,root):
                assert browser.js('city.length') == size
                if size == 250 and not launch_only:
                    browser.size(1520,910)
                    browser.js('reset();applyDisplay(presets.Balanced)')
                    browser.wait('!writing&&!dirty')
                    measure(browser,root,'Idle')
                    browser.js('$("ride").click()')
                    measure(browser,root,'Ride')

if __name__ == '__main__':
    apps = [Path(arg).resolve() for arg in sys.argv[1:]]
    if not apps:
        raise SystemExit("Specify one Complete folder, or two to compare launches.")
    if len(apps) == 1:
        run(apps[0])
    else:
        for i in range(3):
            for app in (apps if i % 2 == 0 else reversed(apps)):
                print(app.name, "launch round", i + 1)
                run(app, launch_only=True)
