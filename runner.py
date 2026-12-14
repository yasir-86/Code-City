"""One explicit, session-scoped Python process with a bounded console."""
from collections import deque
import codecs
import os
import queue
import secrets
import signal
import subprocess
import sys
import threading
from pathlib import Path

from editing import snapshot
from scanner import is_link


def interpreter(root):
    for name in (".venv", "venv", "env"):
        env = root / name
        exe = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
        if (env / "pyvenv.cfg").is_file() and exe.is_file() and not is_link(env.lstat()):
            return exe
    exe = Path(sys.executable)
    return exe.with_name("python.exe") if exe.name.lower() == "pythonw.exe" else exe


def windows_job(process):
    """Closing the last job handle kills descendants, even on desktop exit."""
    import ctypes as ct
    from ctypes import wintypes as wt

    kernel = ct.WinDLL("kernel32", use_last_error=True)
    kernel.CreateJobObjectW.restype = wt.HANDLE
    job = wt.HANDLE(kernel.CreateJobObjectW(None, None))
    if not job:
        raise ct.WinError(ct.get_last_error())
    # JOBOBJECT_EXTENDED_LIMIT_INFORMATION starts with two LARGE_INTEGERs
    # followed by LimitFlags. Remaining quotas and accounting fields are zero.
    info = ct.create_string_buffer(144 if ct.sizeof(ct.c_void_p) == 8 else 112)
    wt.DWORD.from_buffer(info, 16).value = 0x2000  # KILL_ON_JOB_CLOSE
    if not (kernel.SetInformationJobObject(job, 9, info, len(info))
            and kernel.AssignProcessToJobObject(job, wt.HANDLE(process._handle))):
        error = ct.get_last_error()
        kernel.CloseHandle(job)
        raise ct.WinError(error)
    return lambda: kernel.CloseHandle(job)


class Program:
    def __init__(self, root, path, exe):
        self.id = secrets.token_hex(12)
        self.lock = threading.Lock()
        self.output = deque()
        self.size = 0
        self.dropped = False
        self.finished = False
        self.stopped = False
        self.lines = queue.Queue(16)
        args = [str(exe), "-u", "-X", "utf8"]
        # The embeddable distribution's ._pth skips the script directory.
        if list(exe.parent.glob("python*._pth")):
            args += ["-c", "import runpy,sys,os; sys.argv.pop(0); "
                     "sys.path.insert(0,os.path.dirname(sys.argv[0])); "
                     "runpy.run_path(sys.argv[0],run_name='__main__')"]
        self.process = subprocess.Popen(
            [*args, str(path)], cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            start_new_session=os.name != "nt")
        try:
            self.close_job = windows_job(self.process) if os.name == "nt" else self.kill_group
        except OSError:
            self.process.kill()
            self.process.wait()
            self.process.stdin.close()
            self.process.stdout.close()
            raise
        for worker in (self.read, self.write, self.wait):
            threading.Thread(target=worker, daemon=True).start()

    def kill_group(self):
        try:
            os.killpg(self.process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass

    def terminate(self):
        with self.lock:
            if self.close_job:
                self.stopped = self.process.poll() is None
                self.close_job()
                self.close_job = None

    def wait(self):
        self.process.wait()
        self.terminate()
        try:
            self.lines.put_nowait(None)
        except queue.Full:
            pass  # The next write will encounter a closed pipe.

    def write(self):
        try:
            with self.process.stdin as stream:
                while (line := self.lines.get()) is not None:
                    stream.write(line)
                    stream.flush()
        except OSError:
            pass

    def append(self, text):
        with self.lock:
            self.output.append(text)
            self.size += len(text)
            while self.size > 65536:
                self.size -= len(self.output.popleft())
                self.dropped = True

    def read(self):
        decoder = codecs.getincrementaldecoder("utf8")("replace")
        with self.process.stdout as stream:
            while chunk := stream.read1(16384):
                self.append(decoder.decode(chunk))
            self.append(decoder.decode(b"", final=True))
        self.process.wait()
        with self.lock:
            self.finished = True

    def status(self):
        with self.lock:
            text = ("[Earlier output trimmed]\n" if self.dropped else "") + "".join(self.output)
            self.output.clear()
            self.dropped = False
            self.size = 0
            return dict(ok=True, text=text, stopped=self.stopped,
                        code=self.process.returncode if self.finished else None)


class Runner:
    def __init__(self):
        self.current = None
        self.trusted = None

    def reset(self):
        if self.current:
            self.current.terminate()
            self.current.process.wait(timeout=3)
        self.current = self.trusted = None

    def action(self, session, name, body):
        if body.get("revision") != session.revision:
            raise ValueError("Project changed. Select the file again.")
        if name == "run":
            if self.current and not self.current.finished:
                raise ValueError("Stop the running program first.")
            project = session.project
            path, key, _, _ = snapshot(project, body.get("path"))
            if session.edit and session.edit.path == path and session.edit.key != key:
                raise ValueError("File changed on disk. Reload before running.")
            exe = interpreter(project.root)
            trust = (str(project.root), str(exe))
            if self.trusted != trust and body.get("approve") != list(trust):
                return dict(ok=True, confirm=list(trust))
            self.current = Program(project.root, path, exe)
            self.trusted = trust
            return dict(ok=True, id=self.current.id, python=str(exe))
        program = self.current
        if not program or body.get("id") != program.id:
            raise ValueError("That run has ended.")
        if name == "run_status":
            return program.status()
        if name == "run_stop":
            program.terminate()
        elif name == "run_input":
            line = body.get("line")
            if not isinstance(line, str) or len(line) > 4096 or program.finished:
                raise ValueError("Enter up to 4096 characters while running.")
            try:
                program.lines.put_nowait((line + "\n").encode())
            except queue.Full:
                raise ValueError("Input buffer full. Try again shortly.") from None
        return dict(ok=True)
