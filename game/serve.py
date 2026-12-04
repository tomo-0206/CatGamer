import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PROJECT = Path(__file__).resolve().parent.parent
ROOT = Path(__file__).resolve().parent / 'dist'
APK = PROJECT / 'artifacts' / 'CatGamer-test.apk'

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.respond(False)

    def do_HEAD(self):
        self.respond(True)

    def respond(self, head_only):
        path = urlsplit(self.path).path
        names = {'/': ('index.html', 'text/html; charset=utf-8'), '/index.html': ('index.html', 'text/html; charset=utf-8')}
        if path == '/CatGamer-test.apk' and APK.is_file():
            file, mime = APK, 'application/vnd.android.package-archive'
        elif path in names:
            filename, mime = names[path]
            file = ROOT / filename
        else:
            self.send_error(404)
            return
        body = file.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        if file == APK:
            self.send_header('Content-Disposition', 'attachment; filename="CatGamer-test.apk"')
        self.end_headers()
        if not head_only:
            self.wfile.write(body)

    def do_POST(self):
        self.send_error(405)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--bind', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.bind, args.port), Handler)
    print('CatGamer: http://' + args.bind + ':' + str(server.server_port) + '/', flush=True)
    print('Keep this window open while testing. Press Ctrl+C to stop. / 测试时保持窗口打开，按 Control+C 停止。', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == '__main__':
    main()
