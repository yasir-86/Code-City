"""Loopback transport, request checks and self-contained offline page assembly."""
import base64
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import secrets
import re
import subprocess
import threading
import time

HERE = Path(__file__).resolve().parent


def make_server(session,port=0,autoclose=False):
    closing=threading.Event()
    last_seen=[time.monotonic()]
    token=secrets.token_urlsafe(24)
    html=page().encode()
    prefix='/'+token+'/'
    class Handler(BaseHTTPRequestHandler):
        def handle(self):
            self.connection.settimeout(15)
            try:
                super().handle()
            except (ConnectionError,TimeoutError):
                pass  # User closed the window during a request.

        def log_message(self,*args):
            pass

        def correct_host(self):
            return self.headers.get('Host','')==f'127.0.0.1:{self.server.server_port}'

        def respond(self,body,kind,status=200,tag=None):
            self.send_response(status)
            self.send_header('Content-Type',kind)
            self.send_header('Content-Length',str(len(body)))
            self.send_header('Cache-Control','no-store')
            if tag:
                self.send_header('ETag',tag)
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; font-src data:; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'")
            self.end_headers()
            try:
                self.wfile.write(body)
            except ConnectionError:
                pass

        def send_json(self,doc,status=200):
            body=json.dumps(doc,ensure_ascii=True,separators=(',',':')).encode()
            self.respond(body,'application/json; charset=utf-8',status)

        def do_GET(self):
            origin=f'http://127.0.0.1:{self.server.server_port}'
            if not self.correct_host() or self.headers.get('Origin',origin)!=origin or self.headers.get('Sec-Fetch-Site')=='cross-site':
                return self.send_error(403)
            if self.path==prefix:
                closing.clear()
                last_seen[0]=time.monotonic()
                return self.respond(html,'text/html; charset=utf-8')
            if self.path==prefix+'model':
                closing.clear()
                last_seen[0]=time.monotonic()
                tag,model=session.changes(self.headers.get('If-None-Match'))
                if model is None:
                    self.send_response(304)
                    self.send_header('ETag',tag)
                    self.end_headers()
                    return
                body=json.dumps(model,separators=(',',':')).encode()
                return self.respond(body,'application/json; charset=utf-8',tag=tag)
            self.send_error(404)

        def do_POST(self):
            origin=f'http://127.0.0.1:{self.server.server_port}'
            if (not self.correct_host() or self.headers.get('Origin')!=origin or
                not self.path.startswith(prefix+'action/') or self.headers.get_content_type()!='application/json'):
                return self.send_error(403)
            try:
                count=int(self.headers.get('Content-Length','0'))
                if not 2<=count<=12_000_000:
                    raise ValueError('Report upload is limited to 12 MB per import.')
                self.connection.settimeout(10)
                body=json.loads(self.rfile.read(count))
                if not isinstance(body,dict):
                    raise ValueError('Invalid request.')
                action=self.path.removeprefix(prefix+'action/')
                if action=='keep':
                    last_seen[0]=time.monotonic()
                    return self.send_json({'ok':True})
                if action=='close':
                    # A refreshed window must not lose control of a running child.
                    with session.lock:
                        session.runner.reset()
                    if autoclose:
                        closing.set()
                        threading.Timer(1.5,lambda:closing.is_set() and self.server.shutdown()).start()
                    return self.send_json({'ok':True})
                self.send_json(session.action(action,body))
            except (ValueError,OSError,TypeError,RuntimeError,LookupError,SyntaxError,subprocess.TimeoutExpired) as exc:
                self.send_json({'ok':False,'error':str(exc)},400)
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    if autoclose:
        def expire():
            while server.fileno()>=0:
                time.sleep(30)
                if time.monotonic()-last_seen[0]>240:
                    server.shutdown()
                    return
        threading.Thread(target=expire,daemon=True).start()
    return server,f'http://127.0.0.1:{server.server_port}{prefix}'

def page():
    html=(HERE/'city.html').read_text(encoding='utf8')
    # Only expand the bundled template, never substitutions inside source or demo data.
    def asset(match):
        return (HERE / match[1]).read_text(encoding='utf8')
    html = re.sub(r'/\*([a-zA-Z0-9_/-]+\.(?:js|css|json))\*/', asset, html)
    return html.replace('/*city-font*/',base64.b64encode((HERE/'city-bits.ttf').read_bytes()).decode())
