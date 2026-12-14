#!/usr/bin/env python3
"""Static server for the uth folder, plus POST /save/<name> to write precompute results into uth/out/."""
import http.server, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / 'out'


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def do_POST(self):
        m = re.fullmatch(r'/save/([A-Za-z0-9_.-]+)', self.path)
        if not m:
            self.send_error(404)
            return
        OUT.mkdir(exist_ok=True)
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        (OUT / m.group(1)).write_bytes(body)
        self.send_response(204)
        self.end_headers()
        print('saved', m.group(1), len(body), 'bytes', flush=True)


http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
