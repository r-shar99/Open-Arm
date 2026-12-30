# SPDX-License-Identifier: Apache-2.0
"""Web page and JSON API. Runs on the ESP32 and on a computer."""
import asyncio
import json

from hand import Refused

MAX_BODY = 8192
REASONS = {200: "OK", 400: "Bad Request", 403: "Forbidden", 404: "Not Found",
           409: "Conflict", 413: "Too Large"}


def allowed_host(host):
    """Only our own name or a bare address, so other websites can't reach in."""
    name = host.split(":")[0].lower()
    return name in ("localhost", "opengrasp.local") or (
        name.count(".") == 3 and name.replace(".", "").isdigit())


class Server:
    def __init__(self, hand, page="index.html", after=None):
        self.hand, self.page = hand, page
        self.after = after or (lambda cmd: None)

    async def client(self, reader, writer):
        try:
            await asyncio.wait_for(self._serve(reader, writer), 10)
        except (OSError, ValueError, EOFError, asyncio.TimeoutError):
            pass
        finally:
            try:
                writer.close()
                await writer.wait_closed()
            except OSError:
                pass

    async def _serve(self, reader, writer):
        line = (await reader.readline()).decode().split()
        if len(line) < 2:
            return
        method, path = line[0], line[1].split("?")[0]
        head = {}
        for _ in range(40):
            raw = (await reader.readline()).decode().strip()
            if not raw:
                break
            k, _, v = raw.partition(":")
            head[k.lower()] = v.strip()
        else:
            return
        if not allowed_host(head.get("host", "")):
            return await self._json(writer, 403, {"error": "Use the hand's own address"})
        if method == "GET" and path == "/":
            return await self._file(writer)
        if method == "GET" and path == "/api/status":
            return await self._json(writer, 200, self.hand.status())
        if method == "GET" and path == "/api/describe":
            return await self._json(writer, 200, self.hand.describe())
        if method != "POST" or path != "/api/do":
            return await self._json(writer, 404, {"error": "Not found"})
        size = int(head.get("content-length", "0"))
        if not 0 < size <= MAX_BODY:
            return await self._json(writer, 413, {"error": "Command is empty or too long"})
        body = await reader.readexactly(size)     # read it all, or a refusal looks like a dropped line
        # Browsers can't add this header from another site without permission.
        client = head.get("x-open-grasp")
        if client not in ("page", "agent"):
            return await self._json(writer, 403, {"error": "Missing X-Open-Grasp header"})
        try:
            cmd = json.loads(body.decode())
        except ValueError:
            return await self._json(writer, 400, {"error": "Not valid JSON"})
        try:
            out = self.hand.do(cmd, person=client == "page")
            self.after(cmd)
        except Refused as e:
            return await self._json(writer, 409, {"error": str(e)})
        await self._json(writer, 200, out)

    async def _json(self, writer, code, data):
        body = json.dumps(data).encode()
        await self._head(writer, code, "application/json", len(body))
        writer.write(body)
        await writer.drain()

    async def _file(self, writer):
        with open(self.page, "rb") as f:
            f.seek(0, 2)
            size = f.tell()
            f.seek(0)
            await self._head(writer, 200, "text/html; charset=utf-8", size)
            while True:
                part = f.read(1024)
                if not part:
                    break
                writer.write(part)
                await writer.drain()

    async def _head(self, writer, code, kind, size):
        writer.write(("HTTP/1.1 %d %s\r\nContent-Type: %s\r\nContent-Length: %d\r\n"
                      "Cache-Control: no-store\r\nX-Frame-Options: DENY\r\n"
                      "Connection: close\r\n\r\n" % (code, REASONS[code], kind, size)).encode())
        await writer.drain()
