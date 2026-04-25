#!/usr/bin/env python3
import http.server
import json
import os
import socket
import socketserver

PORT = 3100
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dist')


def get_local_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return '127.0.0.1'


local_ip = get_local_ip()

# Write runtime config so the frontend can read it without a rebuild
config = {'skipAuth': True, 'backendHost': local_ip}
config_path = os.path.join(DIST, 'config.json')
with open(config_path, 'w') as f:
    json.dump(config, f)

print(f'Local IP  : {local_ip}')
print(f'Config    : {config}')
print(f'Frontend  : http://{local_ip}:{PORT}')


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        # SPA fallback — unknown paths serve index.html
        full = os.path.join(DIST, self.path.lstrip('/'))
        if not os.path.isfile(full):
            self.path = '/index.html'
        super().do_GET()

    def log_message(self, fmt, *args):
        print(fmt % args)


os.chdir(DIST)

with socketserver.TCPServer(('0.0.0.0', PORT), Handler) as httpd:
    httpd.serve_forever()
