# SPDX-License-Identifier: Apache-2.0
"""Lets an AI agent use the hand, over the Model Context Protocol.

The agent can ask for grips and wrist moves, and combine them into saved skills.
It gets no tool for turning the hand on, setting travel or sending servo angles.

  python open_arm_mcp.py --url http://openarm.local     over Wi-Fi
  python open_arm_mcp.py --port /dev/ttyUSB0            over USB
  python open_arm_mcp.py --url http://localhost:8080    with simulator.py running
"""
import argparse
import json
import re
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from mcp.server.fastmcp import FastMCP
from mcp.server.fastmcp.exceptions import ToolError

from simulator import Refused, rehearse

mcp = FastMCP("open-arm", instructions=(
    "Controls a real robot hand on a bench. It has no sensors: positions are what "
    "was asked for, not measured, and it can't tell whether it is holding anything. "
    "Ask the person to confirm a grip. Start slow and part closed. Rehearse new "
    "sequences first. If the hand is off, only a person can turn it on."))
link = None
skills_dir = Path.home() / ".open-arm" / "skills"


class Web:
    def __init__(self, url):
        self.url = url.rstrip("/")
        # Never send hand commands through an internet proxy.
        self.open = urllib.request.build_opener(urllib.request.ProxyHandler({})).open

    def send(self, cmd):
        req = urllib.request.Request(
            self.url + "/api/do", json.dumps(cmd).encode(),
            {"Content-Type": "application/json", "X-Open-Arm": "agent"})
        try:
            with self.open(req, timeout=5) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            raise ToolError(json.load(e).get("error", "The hand refused")) from None
        except (OSError, ValueError) as e:
            raise ToolError("Can't reach the hand: %s" % e) from None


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
                            raise ToolError(out["error"])
                        return out["ok"]
            except OSError as e:
                raise ToolError("Can't reach the hand: %s" % e) from None
        raise ToolError("The hand didn't answer")


def skill_path(name):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,40}", name):
        raise ToolError("Use lowercase letters, numbers and dashes for a skill's name")
    return skills_dir / (name + ".json")


def try_out(steps):
    try:
        return rehearse(steps)
    except Refused as e:
        raise ToolError(str(e)) from None


@mcp.tool()
def describe() -> dict:
    """What the hand can do, its grip shapes and its limits."""
    return link.send({"do": "describe"})


@mcp.tool()
def status() -> dict:
    """What the hand is doing now. Positions are commanded, not measured."""
    return link.send({"do": "status"})


@mcp.tool()
def grip(shape: str, closed: float = 0.5, firmness: float = 0.0, speed: float = 0.3) -> dict:
    """Close into a shape. closed 0 to 1. firmness adds squeeze and eases off after a few seconds."""
    return link.send({"do": "grip", "shape": shape, "closed": closed,
                      "firmness": firmness, "speed": speed})


@mcp.tool()
def wrist(nod: float | None = None, tilt: float | None = None, speed: float = 0.3) -> dict:
    """Move the wrist, in degrees. nod -40 to 40, forward positive. tilt -20 to 20, right positive."""
    cmd = {"do": "wrist", "speed": speed}
    if nod is not None:
        cmd["nod"] = nod
    if tilt is not None:
        cmd["tilt"] = tilt
    return link.send(cmd)


@mcp.tool()
def release() -> dict:
    """Open the hand. This drops whatever it holds."""
    return link.send({"do": "release"})


@mcp.tool()
def stop() -> dict:
    """Cut the servo signals at once. A person then has to turn the hand on again."""
    return link.send({"do": "stop"})


@mcp.tool()
def rehearse_steps(steps: list[dict]) -> dict:
    """Try steps on a pretend hand first. Checks limits and timing, not contact.

    Each step is one of:
    {"do":"grip","shape":"pinch","closed":0.5,"firmness":0,"speed":0.3},
    {"do":"wrist","nod":10,"tilt":0}, {"do":"release"}, {"do":"wait","s":2}
    """
    return try_out(steps)


@mcp.tool()
def play(steps: list[dict]) -> dict:
    """Rehearse steps, then run them on the hand itself. Returns once they've started."""
    try_out(steps)
    return link.send({"do": "play", "steps": steps})


@mcp.tool()
def save_skill(name: str, purpose: str, steps: list[dict]) -> str:
    """Save steps that worked, so they can be replayed without working them out again."""
    path = skill_path(name)
    result = try_out(steps)
    skills_dir.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"purpose": purpose, "steps": steps}, indent=2))
    return "Saved %s. It takes about %s seconds." % (name, result["seconds"])


@mcp.tool()
def list_skills() -> list[dict]:
    """Saved skills and what they're for."""
    out = []
    for p in sorted(skills_dir.glob("*.json")):
        try:
            out.append({"name": p.stem, **json.loads(p.read_text())})
        except ValueError:
            continue
    return out


@mcp.tool()
def run_skill(name: str) -> dict:
    """Replay a saved skill on the hand."""
    path = skill_path(name)
    if not path.exists():
        raise ToolError("No skill called %s" % name)
    try:
        steps = json.loads(path.read_text())["steps"]
    except (ValueError, KeyError, TypeError):
        raise ToolError("%s is damaged. Save it again" % name) from None
    return play(steps)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    where = p.add_mutually_exclusive_group(required=True)
    where.add_argument("--url")
    where.add_argument("--port")
    a = p.parse_args()
    link = Web(a.url) if a.url else Usb(a.port)
    mcp.run()
