# SPDX-License-Identifier: Apache-2.0
"""Runs on the ESP32 at power-up. See docs/CONTROL.md for setup."""
import asyncio
import json
import os
import select
import sys
import time

import machine
import network

from hand import Hand, Refused
from pca9685 import PCA9685
from server import Server


def load(name):
    try:
        with open(name) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def store(name, data):
    # Write beside it, then swap, so a power cut can't leave half a file.
    with open(name + ".new", "w") as f:
        json.dump(data, f)
    os.rename(name + ".new", name)


def new_password():
    letters = "abcdefghjkmnpqrstuvwxyz23456789"
    return "".join(letters[b % len(letters)] for b in os.urandom(10))


cfg = load("config.json")
if len(cfg.get("ap_password", "")) < 8:
    cfg["ap_password"] = new_password()
    store("config.json", cfg)

s3 = "S3" in os.uname().machine
i2c = machine.I2C(0, sda=machine.Pin(cfg.get("sda", 8 if s3 else 21)),
                  scl=machine.Pin(cfg.get("scl", 9 if s3 else 22)), freq=400000)
oe = machine.Pin(cfg["oe_pin"], machine.Pin.OUT, value=1) if "oe_pin" in cfg else None
button = machine.Pin(cfg.get("button", 0), machine.Pin.IN, machine.Pin.PULL_UP)
low, high = cfg.get("pulse_us", [500, 2500])

board = None


def write(channel, degrees):
    global board
    if board is None:                             # also retries after a loose wire
        board = PCA9685(i2c, low_us=low, high_us=high, oe=oe)
    try:
        board.write(channel, degrees)
    except OSError:
        board = None
        raise


hand = Hand(write, cfg, load("calibration.json"), lambda cal: store("calibration.json", cal))
hand.stop("Off. Turn it on to start.")


def after(cmd):
    if cmd.get("do") == "flip":
        cfg["signs"] = hand.cfg["signs"]
        store("config.json", cfg)


beat = time.ticks_ms()


def watchdog(_):
    if time.ticks_diff(time.ticks_ms(), beat) > 3000:
        machine.reset()                           # restarts with every servo limp


async def motion():
    global beat
    last = time.ticks_us()
    while True:
        now = time.ticks_us()
        hand.tick(time.ticks_diff(now, last) / 1e6)
        last = now
        beat = time.ticks_ms()
        await asyncio.sleep_ms(20)


async def buttons():
    """Tap: on, or stop. Hold 3 seconds: setup."""
    held = 0
    while True:
        await asyncio.sleep_ms(50)
        if button.value() == 0:
            held += 50
            if held == 100 and hand.state != "off":
                hand.stop("Stopped with the button.")
                held = -1000000                   # don't turn on again on release
            elif held == 3000:
                hand.open_setup()
        else:
            if 100 <= held < 3000 and hand.state == "off":
                hand.enable()
            held = 0


async def usb():
    """One JSON command per line in, one reply per line out."""
    poll = select.poll()
    poll.register(sys.stdin, select.POLLIN)
    line = ""
    while True:
        while poll.poll(0):
            c = sys.stdin.read(1)
            if not c:
                break
            if c not in "\r\n":
                line = (line + c)[-8192:]
                continue
            if line.strip():
                answer(line)
            line = ""
        await asyncio.sleep_ms(10)


def answer(line):
    out = {}
    try:
        cmd = json.loads(line)
        if isinstance(cmd, dict):
            out["id"] = cmd.get("id")
        out["ok"] = hand.do(cmd)
    except ValueError:
        out["error"] = "Not valid JSON"
    except Refused as e:
        out["error"] = str(e)
    print(json.dumps(out))


async def wifi():
    if cfg.get("wifi_name"):
        sta = network.WLAN(network.STA_IF)
        sta.active(True)
        sta.connect(cfg["wifi_name"], cfg.get("wifi_password", ""))
        for _ in range(40):
            if sta.isconnected():
                print("# Open http://%s" % sta.ifconfig()[0])
                return
            await asyncio.sleep_ms(500)
        sta.active(False)
        print("# Couldn't join %s, making my own network" % cfg["wifi_name"])
    ap = network.WLAN(network.AP_IF)
    ap.active(True)
    ap.config(essid="Open Grasp", password=cfg["ap_password"], authmode=network.AUTH_WPA2_PSK)
    print("# Join Wi-Fi 'Open Grasp', password %s, then open http://192.168.4.1" % cfg["ap_password"])


async def keep(job):
    """Restart a job that fails, with the hand stopped."""
    while True:
        try:
            await job()
        except Exception as e:
            try:
                hand.stop("Stopped after a fault in the controller.")
                sys.print_exception(e)
            except Exception:
                machine.reset()                   # restarts with every servo limp
        await asyncio.sleep_ms(500)


async def run():
    for job in (motion, buttons, usb):
        asyncio.create_task(keep(job))
    try:
        network.hostname("opengrasp")
        await wifi()
    except (OSError, ValueError, RuntimeError) as e:
        print("# Wi-Fi failed (%s). USB still works" % e)
    await asyncio.start_server(Server(hand, after=after).client, "0.0.0.0", 80)
    while True:
        await asyncio.sleep(3600)


timer = machine.Timer(0)
timer.init(period=1000, mode=machine.Timer.PERIODIC, callback=watchdog)
try:
    asyncio.run(run())
finally:
    timer.deinit()
    hand.stop("Stopped.")
