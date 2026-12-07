#!/usr/bin/env python3
"""FRB local bridge: advertises an authorized repair workstation over Bonjour."""
import json
import os
import secrets
import socket
import subprocess
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from zeroconf import IPVersion, ServiceInfo, Zeroconf

HOST = "0.0.0.0"
PORT = int(os.getenv("FRB_BRIDGE_PORT", "8765"))
TOKEN = os.getenv("FRB_BRIDGE_TOKEN") or secrets.token_urlsafe(24)
SERVICE_TYPE = "_frb._tcp.local."
SERVICE_NAME = f"FRB-{socket.gethostname()}._frb._tcp.local."
def local_lan_ip():
    # Ask the OS which interface it would use for outbound traffic; no packets are sent.
    probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        probe.connect(("192.0.2.1", 80))
        return probe.getsockname()[0]
    except OSError:
        return socket.gethostbyname(socket.gethostname())
    finally:
        probe.close()


LOCAL_IP = local_lan_ip()


def connected_android_devices():
    try:
        result = subprocess.run(["adb", "devices", "-l"], capture_output=True, text=True, timeout=5, check=False)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return []
    devices = []
    for line in result.stdout.splitlines()[1:]:
        parts = line.split()
        if len(parts) < 2 or parts[1] not in ("device", "unauthorized", "offline"):
            continue
        model = next((part.split(":", 1)[1] for part in parts[2:] if part.startswith("model:")), "Android device")
        devices.append({"model": model.replace("_", " "), "state": parts[1]})
    return devices


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self._send(200, {"ok": True, "service": "FRB local bridge", "host": socket.gethostname()})
        if self.path == "/devices":
            if self.headers.get("Authorization") != f"Bearer {TOKEN}":
                return self._send(401, {"error": "Pairing token required"})
            return self._send(200, {"bridge": socket.gethostname(), "devices": connected_android_devices(),
                                    "scope": "ADB devices explicitly connected to this workstation"})
        return self._send(404, {"error": "Not found"})

    def log_message(self, _format, *_args):
        return


def main():
    info = ServiceInfo(SERVICE_TYPE, SERVICE_NAME, addresses=[socket.inet_aton(LOCAL_IP)],
                       port=PORT, properties={"version": "1", "name": socket.gethostname(), "api": "/devices"},
                       server=f"{socket.gethostname()}.local.")
    zeroconf = Zeroconf(ip_version=IPVersion.V4Only)
    zeroconf.register_service(info)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"FRB bridge: http://{LOCAL_IP}:{PORT}")
    print(f"Pairing token (keep private): {TOKEN}")
    print("Bonjour service advertised as _frb._tcp.local.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        zeroconf.unregister_service(info)
        zeroconf.close()


if __name__ == "__main__":
    main()
