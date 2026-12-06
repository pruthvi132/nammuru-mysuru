"""Serve dist-web like the artifact host would, with /_blob/<id> mapped back to the local model files."""
import http.server, json, os, sys, functools
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DIST = os.path.join(ROOT, 'dist-web')
blobs = {}
for path, url in json.load(open(os.path.join(ROOT, 'web/assets.json'))).items():
    blobs[url.rstrip('/').split('/')[-1]] = os.path.join(ROOT, 'public', path.lstrip('/'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0]
        if p.startswith('/_blob/'):
            f = blobs.get(p.split('/')[2])
            if not f or not os.path.exists(f):
                self.send_error(404); return
            data = open(f, 'rb').read()
            self.send_response(200); self.send_header('Content-Type', 'model/gltf-binary'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data); return
        return super().do_GET()
port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=DIST)).serve_forever()
