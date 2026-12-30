# SPDX-License-Identifier: Apache-2.0
"""Open Grasp motion core.

Turns intent ("pinch, half closed") into servo angles and enforces every limit,
whoever is asking. Plain Python with no hardware in it, so the same file runs on
the ESP32 under MicroPython, in the simulator and in the tests.
"""

FINGERS = ("index", "middle", "ring", "little")
THUMB = ("swing", "bend")
GRIPPERS = FINGERS + THUMB
WRIST = ("nod", "tilt")
JOINTS = GRIPPERS + WRIST

# Spool travel that calibration can never exceed, in degrees.
CAPS = {"index": 170, "middle": 170, "ring": 170, "little": 170,
        "swing": 105, "bend": 105, "nod": 90, "tilt": 65}
# How far the wrist itself moves at the ends of its spool travel, in degrees.
WRIST_RANGE = {"nod": 40, "tilt": 20}

# Each grip as a share of that joint's full travel, from the poses in the
# hand's design. "lead" moves first when closing and last when opening, so the
# thumb never gets trapped under the fingers.
SHAPES = {
    "pinch": {"lead": THUMB, "index": 0.475, "swing": 0.80, "bend": 0.25},
    "middle_pinch": {"lead": THUMB, "middle": 0.475, "index": 0.125,
                     "swing": 1.0, "bend": 0.025},
    "ball": {"lead": THUMB, "index": 0.5, "middle": 0.5, "ring": 0.5,
             "little": 0.55, "bend": 0.8},
    "fist": {"lead": FINGERS, "index": 0.95, "middle": 0.95, "ring": 0.95,
             "little": 0.95, "swing": 0.44, "bend": 0.65},
    "point": {"lead": FINGERS, "middle": 0.95, "ring": 0.95, "little": 0.95,
              "swing": 0.44, "bend": 0.675},
}

DEFAULTS = {
    # Servo board outputs, from step 19 of the build guide.
    "channels": {"ring": 0, "middle": 1, "swing": 2, "little": 3, "index": 4,
                 "bend": 5, "nod": 6, "tilt": 7},
    # 1 if the servo angle grows as the finger closes, otherwise -1.
    "signs": {"ring": 1, "middle": 1, "little": 1, "index": -1, "swing": -1,
              "bend": -1, "nod": 1, "tilt": 1},
    "max_rate": 120,     # spool degrees a second at speed 1
    "max_moving": 4,     # servos moving at once, to spare the power supply
    "strain_s": 8,       # seconds of hard grip before it eases off
    "hold_s": 60,        # seconds the hand may stay closed before it opens
    "end_gap": 5,        # degrees kept clear of the servo's own end stop
}

EASY = 0.85              # above this share of travel, a grip counts as hard
SQUEEZE = 0.15           # extra travel that firmness 1 adds
SWING_TO_BEND = 1 / 3    # swinging the thumb slackens its bend line
MARGIN = 3               # calibration backs off this far from the stop
MAX_STEPS = 50
MAX_WAIT_S = 10
LIVE = "live"            # the shape's name while the hand follows a person's
LIVE_GAP_S = 0.4         # silence after which it freezes where it is
LAG = 15                 # degrees a finger may trail before the thumb waits

OFF, READY, SETUP = "off", "ready", "setup"


class Refused(Exception):
    """A command the hand won't carry out. The message is for the person."""


def number(cmd, key, low, high, default=None):
    v = cmd.get(key, default)
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise Refused("%s must be a number from %s to %s" % (key, low, high))
    if not low <= v <= high:  # also catches NaN
        raise Refused("%s must be from %s to %s" % (key, low, high))
    return v


class Hand:
    """write(channel, degrees or None) drives one servo; None lets it go limp."""

    def __init__(self, write, config=None, calibration=None, save=None):
        self.cfg = dict(DEFAULTS)
        for k, v in (config or {}).items():
            if k in ("channels", "signs"):
                merged = dict(DEFAULTS[k])
                merged.update(v)
                v = merged
            if k in DEFAULTS:
                self.cfg[k] = v
        self.write = write
        self.save = save or (lambda cal: None)
        self.cal = {}
        for j, c in (calibration or {}).items():
            self._load_cal(j, c)
        self.state = OFF
        self.event = "Off. Turn it on to start."
        self.pos = {j: 0.0 for j in JOINTS}       # spool degrees
        self.live = set()                         # servos being driven
        self.waking = []
        self.wake_in = 0
        self.heat = 0.0
        self.hot = False
        self.closed_for = 0.0
        self._clear()

    def _load_cal(self, j, c):
        if j not in JOINTS or not isinstance(c, dict):
            return
        cap = CAPS[j]
        good = {}
        for end in (("closed",) if j in GRIPPERS else ("pos", "neg")):
            v = c.get(end)
            if isinstance(v, (int, float)) and 5 <= abs(v) <= cap:
                good[end] = v
        if j in GRIPPERS and good.get("closed", 1) < 0:
            return
        self.cal[j] = good

    def _clear(self):
        self.shape = None
        self.closed = 0.0
        self.firmness = 0.0
        self.speed = 0.5
        self.goals = []                           # stages still to reach
        self.wrist_goal = {"nod": 0.0, "tilt": 0.0}
        self.steps = []
        self.wait = 0.0
        self.jogging = None
        self.follow = None                        # latest live targets, in spool degrees
        self.follow_age = 0.0
        self.must_open = False

    # ---- commands ---------------------------------------------------------

    def do(self, cmd, person=False):
        """Run one command. person=True means a human is at the controls."""
        try:
            return self._do(cmd, person)
        except OSError:
            self.stop("The servo board stopped answering. Check its wiring.")
            raise Refused(self.event)

    def _do(self, cmd, person):
        if not isinstance(cmd, dict):
            raise Refused("A command must be an object")
        what = cmd.get("do")
        if what == "stop":
            self.stop("Stopped.")
        elif what in ("status", "describe"):
            pass
        elif what == "enable":
            if not person:
                raise Refused("Only a person can turn the hand on")
            self.enable()
        elif what in ("park", "jog", "mark", "flip"):
            if not person or self.state != SETUP:
                raise Refused("Hold the board's button for 3 seconds to open setup")
            getattr(self, "_" + what)(cmd)
        elif what in ("grip", "wrist", "release", "play", "follow"):
            if self.state == SETUP:
                raise Refused("Finish setup first")
            if self.state != READY:
                raise Refused("The hand is off. A person has to turn it on")
            if self.waking:
                raise Refused("The hand is still starting. Try again in 2 seconds")
            self.check(cmd)
            self.steps = []
            self.wait = 0.0
            if what == "follow":
                self._follow(cmd)
                return self.status()
            self._freeze()
            if what == "play":
                self.steps = [dict(s) for s in cmd["steps"]]
                self.event = "Playing %d steps." % len(self.steps)
            else:
                self._start(cmd)
        else:
            raise Refused("Unknown command")
        return self.describe() if what == "describe" else self.status()

    def check(self, cmd, inside=False):
        """Refuse a bad command before anything moves."""
        if not isinstance(cmd, dict):
            raise Refused("Each step must be an object")
        what = cmd.get("do")
        if what == "grip":
            if cmd.get("shape") not in tuple(SHAPES):
                raise Refused("shape must be one of " + ", ".join(sorted(SHAPES)))
            number(cmd, "closed", 0, 1, 1)
            number(cmd, "firmness", 0, 1, 0)
            number(cmd, "speed", 0.1, 1, 0.5)
            self._need(GRIPPERS)
        elif what == "wrist":
            if "nod" not in cmd and "tilt" not in cmd:
                raise Refused("wrist needs nod or tilt, in degrees")
            number(cmd, "speed", 0.1, 1, 0.5)
            for j in WRIST:
                if j in cmd:
                    number(cmd, j, -WRIST_RANGE[j], WRIST_RANGE[j])
                    self._need((j,))
        elif what == "release":
            number(cmd, "speed", 0.1, 1, 0.5)
        elif what == "follow" and not inside:
            for j in GRIPPERS:
                number(cmd, j, 0, 1, 0)
            for j in WRIST:
                if j in cmd:
                    number(cmd, j, -WRIST_RANGE[j], WRIST_RANGE[j])
                    self._need((j,))
            self._need(GRIPPERS)
        elif what == "wait" and inside:
            number(cmd, "s", 0, MAX_WAIT_S)
        elif what == "play" and not inside:
            steps = cmd.get("steps")
            if not isinstance(steps, list) or not 1 <= len(steps) <= MAX_STEPS:
                raise Refused("steps must be a list of 1 to %d commands" % MAX_STEPS)
            for i, s in enumerate(steps):
                try:
                    self.check(s, True)
                except Refused as e:
                    raise Refused("Step %d: %s" % (i + 1, e))
        else:
            raise Refused("A step can be grip, wrist, release or wait")

    def _need(self, joints):
        for j in joints:
            ends = ("closed",) if j in GRIPPERS else ("pos", "neg")
            for end in ends:
                if end not in self.cal.get(j, {}):
                    raise Refused("Set the travel of %s in setup first" % j)

    def _start(self, cmd):
        what = cmd["do"]
        if what == "wait":
            self.wait = cmd["s"]
            return
        self.speed = cmd.get("speed", 0.5)
        if what == "wrist":
            for j in WRIST:
                if j in cmd:
                    self._aim_wrist(j, cmd[j])
            self.event = "Moving the wrist."
        elif what == "release":
            self._open()
            self.event = "Opening."
        else:
            self._grip(cmd["shape"], cmd.get("closed", 1), cmd.get("firmness", 0))
            self.event = "%s, %d%% closed." % (cmd["shape"], round(self.closed * 100))

    def _follow(self, cmd):
        """Track a person's hand. Needs a fresh command every LIVE_GAP_S."""
        share = {j: cmd.get(j, 0) for j in GRIPPERS}
        if self.must_open:
            if max(share.values()) > 0.15:
                raise Refused("It opened to rest. Open your own hand to carry on")
            self.must_open = False
        if self.follow is None:
            self.goals = []
            self.event = "Following your hand."
        self.follow = {j: share[j] * self.cal[j]["closed"] for j in GRIPPERS}
        self.follow_age = 0.0
        self.shape = LIVE
        self.closed = max(share.values())
        self.firmness = 0.0
        self.speed = 1
        for j in WRIST:
            if j in cmd:
                self._aim_wrist(j, cmd[j])

    def _freeze(self):
        """Stop following and hold still."""
        if self.follow is not None:
            self.follow = None
            self.wrist_goal = {j: self.pos[j] for j in WRIST}
            self.event = "Holding still."

    def _follow_goal(self):
        """Where to head this tick, keeping the thumb from getting trapped."""
        cap = EASY if self.hot else 1.0
        goal = {j: min(v, cap * self.cal[j]["closed"]) for j, v in self.follow.items()}
        gap = {j: goal[j] - self.pos[j] for j in GRIPPERS}
        if any(gap[f] > LAG for f in FINGERS):        # fingers close first
            for j in THUMB:
                goal[j] = min(goal[j], self.pos[j])
        elif any(gap[j] < -LAG for j in THUMB):       # and open last
            for f in FINGERS:
                goal[f] = max(goal[f], self.pos[f])
        # Ignore tiny changes, so tracking jitter doesn't make the servos buzz.
        return {j: v for j, v in goal.items() if abs(v - self.pos[j]) >= 1.5}

    def _aim_wrist(self, j, degrees):
        part = degrees / WRIST_RANGE[j]
        self.wrist_goal[j] = abs(part) * self.cal[j]["pos" if part >= 0 else "neg"]

    def _open(self):
        lead = SHAPES[self.shape]["lead"] if self.shape in SHAPES else FINGERS
        lag = [j for j in GRIPPERS if j not in lead]
        self.goals = [{j: 0.0 for j in lag}, {j: 0.0 for j in GRIPPERS}]
        self.closed = 0.0
        self.firmness = 0.0

    def _grip(self, shape, closed, firmness):
        goals = []
        if self.shape not in (None, shape) and self.is_closed():
            self._open()                          # open before changing shape
            goals = self.goals
        opening = not goals and closed < self.closed
        self.shape, self.closed = shape, closed
        self.firmness = 0.0 if self.hot else firmness
        final = self._targets()
        lead = SHAPES[shape]["lead"]
        first = {j: v for j, v in final.items() if (j in lead) != opening}
        self.goals = goals + [first, final]

    def _targets(self):
        out = {}
        for j in GRIPPERS:
            share = SHAPES[self.shape].get(j, 0.0) * self.closed
            if share and j != "swing" and not self.hot:
                share += self.firmness * SQUEEZE * self.closed
            share = min(share, EASY if self.hot else 1.0)
            out[j] = share * self.cal[j]["closed"]
        return out

    def is_closed(self):
        return any(self.pos[j] > 3 for j in GRIPPERS)

    # ---- power and setup --------------------------------------------------

    def enable(self):
        if self.state == SETUP:
            self.stop("Setup closed.")
        if self.state == READY:
            return
        self._clear()
        self.state = READY
        self._wake()
        self.event = "On."

    def open_setup(self):
        self.stop("")
        self.state = SETUP
        self.event = "Setup is open."

    def _wake(self):
        # One servo at a time, all to open and straight.
        self.pos = {j: 0.0 for j in JOINTS}
        self.waking = list(JOINTS)
        self.wake_in = 0

    def stop(self, why):
        self.state = OFF
        self._clear()
        self.waking = []
        self.live = set()
        self.closed_for = 0.0
        self.event = why
        # Try every servo, even if one write fails.
        failed = None
        for j in JOINTS:
            try:
                self.write(self.cfg["channels"][j], None)
            except OSError as e:
                failed = e
        if failed:
            self.event = "Stopped, but the servo board isn't answering. Cut the servo power."

    def _joint(self, cmd):
        j = cmd.get("joint")
        if j not in JOINTS:
            raise Refused("joint must be one of " + ", ".join(JOINTS))
        return j

    def _park(self, cmd):
        self.jogging = None
        if all(j in self.live for j in JOINTS):
            self.goals = [{j: 0.0 for j in JOINTS}]
            self.speed = 0.3
        else:
            self.goals = []
            self._wake()
        self.event = "Parked. Fit the spools now, or start setting travel."

    def _jog(self, cmd):
        j = self._joint(cmd)
        step = number(cmd, "step", -5, 5)
        if self.waking or j not in self.live:
            raise Refused("Park the servos first")
        if self.goals:
            raise Refused("Wait for the last joint to go back")
        if any(self.pos[k] != 0 for k in JOINTS if k != j):
            raise Refused("Another joint is still away from its start. Send it back first")
        low = 0 if j in GRIPPERS else -CAPS[j]
        self.pos[j] = max(low, min(CAPS[j], self.pos[j] + step))
        self._drive(j)
        self.jogging = j
        self.event = "%s is at %d degrees." % (j, self.pos[j])

    def _mark(self, cmd):
        j = self._joint(cmd)
        if j != self.jogging:
            raise Refused("Step %s to its stop first" % j)
        at = self.pos[j]
        end = "closed" if j in GRIPPERS else cmd.get("end")
        if end not in ("closed", "pos", "neg"):
            raise Refused("end must be pos or neg")
        if abs(at) < 5 + MARGIN:
            raise Refused("That's too close to the start to be the end of travel")
        saved = dict(self.cal.get(j, {}))
        other = saved.get("neg" if end == "pos" else "pos")
        value = at - MARGIN if at > 0 else at + MARGIN
        if other is not None and (other > 0) == (value > 0):
            raise Refused("Both ends of %s can't be on the same side" % j)
        saved[end] = value
        self.cal[j] = saved
        self.save(self.cal)
        self.goals = [{j: 0.0}]                   # glide back to the start
        self.speed = 0.3
        self.jogging = None
        self.event = "Saved %s, %d degrees." % (j, value)

    def _flip(self, cmd):
        j = self._joint(cmd)
        if j in WRIST:
            raise Refused("The wrist doesn't need this. Mark its two ends instead")
        # The caller must save cfg["signs"]. Going limp avoids a sudden half turn.
        self.cfg["signs"] = dict(self.cfg["signs"])
        self.cfg["signs"][j] = -self.cfg["signs"][j]
        self.cal.pop(j, None)
        self.save(self.cal)
        self.pos[j] = 0.0
        self.live.discard(j)
        self.goals = []
        self.jogging = None
        self.write(self.cfg["channels"][j], None)
        self.event = "%s now turns the other way. Park again before going on." % j

    # ---- motion -----------------------------------------------------------

    def servo_angle(self, j):
        turn = self.pos[j]
        if j == "bend":
            turn += self.pos["swing"] * SWING_TO_BEND
        sign = self.cfg["signs"][j]
        gap = self.cfg["end_gap"]
        home = 90 if j in WRIST else (gap if sign > 0 else 180 - gap)
        return max(0, min(180, home + sign * turn))

    def _drive(self, j):
        self.live.add(j)
        self.write(self.cfg["channels"][j], self.servo_angle(j))

    def tick(self, dt):
        """Advance by dt seconds. Call about 50 times a second."""
        dt = max(0.0, min(dt, 0.1))
        self._cool(dt)
        if self.state == OFF:
            return
        try:
            self._tick(dt)
        except OSError:
            self.stop("The servo board stopped answering. Check its wiring.")

    def _tick(self, dt):
        if self.waking:
            self.wake_in -= dt
            if self.wake_in <= 0:
                self._drive(self.waking.pop(0))
                self.wake_in = 0.2
            return
        if self.follow is not None:
            self.follow_age += dt
            if self.follow_age > LIVE_GAP_S:
                self._freeze()
        moving = self._move(dt)
        if self.state != READY:
            return
        if self.is_closed():
            self.closed_for += dt
            if self.closed_for >= self.cfg["hold_s"] and self.closed > 0:
                self.steps = []
                self.wait = 0.0
                self._freeze()
                self.must_open = True
                self._open()
                self.event = "Opened by itself after %d seconds closed." % self.cfg["hold_s"]
                return
        else:
            self.closed_for = 0.0
        if self.wait > 0:
            if not moving:
                self.wait -= dt
        elif self.steps and not moving:
            self._start(self.steps.pop(0))

    def _move(self, dt):
        reach = self.cfg["max_rate"] * self.speed * dt
        budget = self.cfg["max_moving"]
        goal = dict(self.goals[0]) if self.goals else {}
        if self.state == READY:
            goal.update(self.wrist_goal)
        order = JOINTS
        if self.follow is not None:
            goal.update(self._follow_goal())
            # Furthest behind first, so no joint waits for long.
            order = sorted(JOINTS, key=lambda j: -abs(goal.get(j, self.pos[j]) - self.pos[j]))
        moved = []
        waiting = False
        for j in order:
            if j not in goal or j not in self.live:
                continue
            gap = goal[j] - self.pos[j]
            if gap == 0:
                continue
            if budget == 0:
                waiting = True
                continue
            budget -= 1
            self.pos[j] = goal[j] if abs(gap) <= reach else self.pos[j] + (reach if gap > 0 else -reach)
            moved.append(j)
        for j in moved:
            self._drive(j)
        if "swing" in moved and "bend" not in moved:
            self._drive("bend")
        if self.goals and all(self.pos[j] == v for j, v in self.goals[0].items()):
            self.goals.pop(0)
        return bool(moved or waiting or self.goals)

    def _cool(self, dt):
        limit = self.cfg["strain_s"]
        hard = self.state == READY and self.is_closed() and (
            self.firmness > 0 or any(
                self.pos[j] > EASY * self.cal[j]["closed"] + 0.01
                for j in GRIPPERS if j != "swing" and self.cal.get(j)))
        self.heat = max(0.0, min(1.0, self.heat + (dt / limit if hard else -dt / (4 * limit))))
        if self.heat >= 1 and not self.hot:
            self.hot = True
            if self.closed > 0 and self.shape == LIVE:
                if self.follow is None:
                    self.goals = [{j: min(self.pos[j], EASY * self.cal[j]["closed"])
                                   for j in GRIPPERS}]
                self.event = "Eased the grip to keep the servos cool."
            elif self.closed > 0:
                self.firmness = 0.0
                self.goals = self.goals[:-1] + [self._targets()]
                self.event = "Eased the grip to keep the servos cool."
        elif self.heat <= 0.3:
            self.hot = False

    # ---- reports ----------------------------------------------------------

    def status(self):
        return {
            "state": self.state, "event": self.event, "shape": self.shape,
            "closed": self.closed, "firmness": self.firmness,
            "moving": bool(self.goals or self.waking or any(
                self.pos[j] != self.wrist_goal[j] for j in WRIST)) if self.state == READY
            else bool(self.goals or self.waking),
            "playing": len(self.steps), "following": self.follow is not None, "resting": self.hot,
            "wrist": {j: self._wrist_now(j) for j in WRIST},
            "spools": {j: round(self.pos[j], 1) for j in JOINTS},
            "calibration": self.cal,
        }

    def _wrist_now(self, j):
        p = self.pos[j]
        for end, sign in (("pos", 1), ("neg", -1)):
            c = self.cal.get(j, {}).get(end)
            if c and p and (c > 0) == (p > 0):
                return round(sign * WRIST_RANGE[j] * p / c, 1)
        return 0.0

    def describe(self):
        return {
            "name": "Open Grasp hand", "version": 1,
            "commands": {
                "grip": {"shape": sorted(SHAPES), "closed": [0, 1],
                         "firmness": [0, 1], "speed": [0.1, 1]},
                "wrist": {"nod": [-40, 40], "tilt": [-20, 20], "speed": [0.1, 1]},
                "release": {"speed": [0.1, 1]},
                "play": {"steps": "1 to %d of grip, wrist, release or wait" % MAX_STEPS,
                         "wait": {"s": [0, MAX_WAIT_S]}},
                "stop": {},
            },
            "limits": {"hard_grip_s": self.cfg["strain_s"],
                       "closed_s": self.cfg["hold_s"],
                       "servos_moving": self.cfg["max_moving"]},
            "senses": [],
            "notes": "Positions are what was asked for, not measured. The hand "
                     "can't feel contact, so a person has to confirm a grip.",
        }
