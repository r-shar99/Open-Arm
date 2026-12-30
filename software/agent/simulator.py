# SPDX-License-Identifier: Apache-2.0
"""A pretend hand on your computer: python simulator.py, then open the address it prints.

It runs the same motion core and web page as the ESP32. It models limits and
timing, not contact, friction or strength.
"""
import argparse
import asyncio
import sys
from pathlib import Path

BOARD = Path(__file__).resolve().parent.parent / "board"
sys.path.insert(0, str(BOARD))
from hand import Hand, Refused  # noqa: E402
from server import Server  # noqa: E402

# Travel the build guide expects.
EXPECTED = {"index": 165, "middle": 165, "ring": 165, "little": 165,
            "swing": 100, "bend": 95}
CALIBRATION = {j: {"closed": v} for j, v in EXPECTED.items()}
CALIBRATION["nod"] = {"pos": 85, "neg": -85}
CALIBRATION["tilt"] = {"pos": 60, "neg": -60}


def make_hand(calibrated=True):
    servos = {}
    hand = Hand(servos.__setitem__, calibration=CALIBRATION if calibrated else None)
    hand.servos = servos
    return hand


def rehearse(steps, limit_s=600):
    """Play steps on a fresh pretend hand. Returns what would happen."""
    hand = make_hand()
    hand.enable()
    while hand.waking:
        hand.tick(0.02)
    hand.do({"do": "play", "steps": steps})
    t, log, last = 0.0, [], None
    while t < limit_s:
        hand.tick(0.02)
        t += 0.02
        if hand.event != last:
            last = hand.event
            log.append({"at_s": round(t, 1), "event": last})
        s = hand.status()
        if not (s["moving"] or s["playing"] or hand.wait > 0):
            break
    return {"seconds": round(t, 1), "timeline": log,
            "ends_closed": hand.is_closed(), "spools": s["spools"]}


async def serve(port, setup):
    hand = make_hand(calibrated=not setup)
    if setup:
        hand.open_setup()
    server = await asyncio.start_server(
        Server(hand, BOARD / "index.html").client, "127.0.0.1", port)
    print("Pretend hand at http://localhost:%d" % port)
    loop = asyncio.get_running_loop()
    last = loop.time()
    async with server:
        while True:
            now = loop.time()
            hand.tick(now - last)
            last = now
            await asyncio.sleep(0.02)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port", type=int, default=8080)
    p.add_argument("--setup", action="store_true", help="start in setup, uncalibrated")
    a = p.parse_args()
    try:
        asyncio.run(serve(a.port, a.setup))
    except KeyboardInterrupt:
        pass
