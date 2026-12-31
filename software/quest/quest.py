# SPDX-License-Identifier: Apache-2.0
"""Drive the hand from a Meta Quest headset. Run it on your computer:

  python quest.py --url http://opengrasp.local      hand on Wi-Fi
  python quest.py --port /dev/ttyUSB0             hand on USB
  python quest.py --url http://localhost:8080     with simulator.py running

Then open the address it prints in the Quest's browser. Add --cable if the
headset is plugged into this computer and set up for adb.
"""
import argparse
import datetime
import hmac
import ipaddress
import json
import secrets
import socket
import ssl
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "agent"))
from links import LinkError, Usb, Web  # noqa: E402

ALLOWED = ("status", "enable", "follow", "release", "stop")
MAX_WRONG = 10


def my_address():
    """This computer's address on the local network."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))           # picks a route, sends nothing
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def certificate(folder, address):
    """A certificate for this computer. WebXR only works on secure pages."""
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.x509.oid import NameOID

    folder.mkdir(parents=True, exist_ok=True)
    path = folder / ("quest-%s.pem" % address)
    if path.exists():
        return path
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Open Grasp")])
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name)
            .public_key(key.public_key()).serial_number(x509.random_serial_number())
            .not_valid_before(now - datetime.timedelta(days=1))
            .not_valid_after(now + datetime.timedelta(days=365))
            .add_extension(x509.SubjectAlternativeName(
                [x509.IPAddress(ipaddress.ip_address(address))]), False)
            .sign(key, hashes.SHA256()))
    path.touch(mode=0o600)
    path.write_bytes(key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption()) + cert.public_bytes(serialization.Encoding.PEM))
    return path


def make_server(link, host, port, code):
    """code guards the hand from others on the network."""
    wrong = [0]

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"             # keeps the connection open between commands
        disable_nagle_algorithm = True
        timeout = 30

        def log_message(self, *args):
            pass

        def reply(self, status, body, kind="application/json"):
            if not isinstance(body, bytes):
                body = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path.split("?")[0] == "/":
                self.reply(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
            elif self.path == "/hand.js":
                self.reply(200, (HERE / "hand.js").read_bytes(), "text/javascript; charset=utf-8")
            else:
                self.reply(404, {"error": "Not found"})

        def do_POST(self):
            size = self.headers.get("Content-Length", "")
            if not size.isdigit() or not 0 < int(size) <= 4096:
                self.close_connection = True
                return self.reply(413, {"error": "Command is empty or too long"})
            body = self.rfile.read(int(size))
            if self.path != "/do":
                return self.reply(404, {"error": "Not found"})
            if wrong[0] >= MAX_WRONG:
                return self.reply(403, {"error": "Too many wrong codes. Restart quest.py"})
            # A custom header also stops other websites from posting here.
            if not hmac.compare_digest(self.headers.get("X-Code", "").encode(), code.encode()):
                wrong[0] += 1
                return self.reply(403, {"error": "Enter the code that quest.py printed"})
            try:
                cmd = json.loads(body)
                if cmd.get("do") not in ALLOWED:
                    raise ValueError
            except (ValueError, AttributeError):
                return self.reply(400, {"error": "The headset can't send that"})
            try:
                self.reply(200, link.send(cmd))
            except LinkError as e:
                self.reply(409, {"error": str(e)})

    class Bridge(ThreadingHTTPServer):
        daemon_threads = True

        def handle_error(self, request, client_address):
            # Browsers drop connections while they show the certificate warning.
            if not isinstance(sys.exc_info()[1], OSError):
                super().handle_error(request, client_address)

    return Bridge((host, port), Handler)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    where = p.add_mutually_exclusive_group(required=True)
    where.add_argument("--url")
    where.add_argument("--port")
    p.add_argument("--cable", action="store_true", help="headset on USB, using adb reverse")
    p.add_argument("--listen", type=int, default=8443)
    a = p.parse_args()
    link = Web(a.url, "page") if a.url else Usb(a.port)
    code = "%06d" % secrets.randbelow(10 ** 6)
    if a.cable:
        server = make_server(link, "127.0.0.1", a.listen, code)
        print("1. Run: adb reverse tcp:%d tcp:%d" % (a.listen, a.listen))
        print("2. In the Quest browser, open http://localhost:%d" % a.listen)
    else:
        address = my_address()
        server = make_server(link, "0.0.0.0", a.listen, code)
        tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        tls.load_cert_chain(certificate(Path.home() / ".open-grasp", address))
        # Shake hands in each connection's own thread, so one slow client can't block the rest.
        server.socket = tls.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
        print("In the Quest browser, open https://%s:%d" % (address, a.listen))
        print("It will warn that the certificate isn't trusted. It's this computer's own, so go ahead.")
    print("Code: %s" % code)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
