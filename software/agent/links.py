# SPDX-License-Identifier: Apache-2.0
"""Ways for a computer to reach the hand: over Wi-Fi or USB."""
import json
import threading
import time
import urllib.error
import urllib.request


class LinkError(Exception):
    """The hand refused, or can't be reached. The message is for the person."""


class Web:
    def __init__(self, url, client="agent"):
        self.url, self.client = url.rstrip("/"), client
        # Never send hand commands through an internet proxy.
        self.open = urllib.request.build_opener(urllib.request.ProxyHandler({})).open

    def send(self, cmd):
        req = urllib.request.Request(
            self.url + "/api/do", json.dumps(cmd).encode(),
            {"Content-Type": "application/json", "X-Open-Grasp": self.client})
        try:
            with self.open(req, timeout=5) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            raise LinkError(json.load(e).get("error", "The hand refused")) from None
        except (OSError, ValueError) as e:
            raise LinkError("Can't reach the hand: %s" % e) from None


class Usb:
    def __init__(self, port):
        import serial
        self.port = serial.Serial()
        self.port.port, self.port.baudrate, self.port.timeout = port, 115200, 0.2
        self.port.dtr = self.port.rts = False     # don't reset the board on opening
        self.port.open()
        self.lock, self.n = threading.Lock(), 0

    def send(self, cmd):
        with self.lock:
            self.n += 1
            try:
                self.port.write((json.dumps(dict(cmd, id=self.n)) + "\n").encode())
                end = time.monotonic() + 5
                buf = b""
                while time.monotonic() < end:
                    buf += self.port.readline()
                    if not buf.endswith(b"\n"):
                        continue
                    line, buf = buf, b""
                    try:
                        out = json.loads(line)
                    except ValueError:
                        continue                  # a log line or the echo
                    if isinstance(out, dict) and out.get("id") == self.n and "do" not in out:
                        if "error" in out:
                            raise LinkError(out["error"])
                        return out["ok"]
            except OSError as e:
                raise LinkError("Can't reach the hand: %s" % e) from None
        raise LinkError("The hand didn't answer")
