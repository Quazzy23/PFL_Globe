import sys
sys.dont_write_bytecode = True

import argparse
import functools
import http.server
import os
import threading
import webbrowser

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE = os.path.join(BASE_DIR, "index.html")
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000
PORT_ATTEMPTS = 25


class StaticRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, format, *args):
        pass


def build_server(host, preferred_port):
    handler = functools.partial(StaticRequestHandler, directory=BASE_DIR)
    last_error = None
    for port in range(preferred_port, preferred_port + PORT_ATTEMPTS):
        try:
            server = http.server.ThreadingHTTPServer((host, port), handler)
            return server, port
        except OSError as e:
            last_error = e
    raise OSError(
        f"No free port in range {preferred_port}-{preferred_port + PORT_ATTEMPTS - 1}"
    ) from last_error


def open_browser(url):
    try:
        opened = webbrowser.open(url, new=2)
        if not opened:
            print(f"Could not open browser automatically. Open manually: {url}")
    except Exception:
        print(f"Could not open browser automatically. Open manually: {url}")


def parse_args():
    parser = argparse.ArgumentParser(
        description="Serve the static PFL Globe site locally."
    )
    parser.add_argument("--host", default=DEFAULT_HOST, help="Host to bind the local server.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Preferred local port.")
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Do not open the browser automatically.",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    print("Starting script: RUN_MAP")

    if not os.path.isfile(INDEX_FILE):
        print(f"[ERROR] Map page not found: {INDEX_FILE}")
        return 1

    try:
        server, port = build_server(args.host, args.port)
    except OSError as e:
        print(f"[ERROR] Failed to start local server: {e}")
        return 1

    browser_host = "127.0.0.1" if args.host in ("0.0.0.0", "::") else args.host
    url = f"http://{browser_host}:{port}/"
    print(f"Local server: {url}")
    print(f"Map folder: {BASE_DIR}")
    print("Database: Hugging Face SQLite loaded by the browser")
    print("Press Ctrl+C to stop.")

    timer = None
    if not args.no_browser:
        timer = threading.Timer(0.35, open_browser, args=(url,))
        timer.daemon = True
        timer.start()

    try:
        server.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        print("\nStopping local server...")
    finally:
        if timer is not None:
            timer.cancel()
        server.server_close()
        print("Script ended: RUN_MAP")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
