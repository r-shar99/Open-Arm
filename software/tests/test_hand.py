# SPDX-License-Identifier: Apache-2.0
"""Run with: python -m unittest discover software/tests. Also runs under MicroPython."""
import sys

try:
    import unittest
    from pathlib import Path
    for d in ("board", "agent"):
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / d))
    Case = unittest.TestCase
except ImportError:
    unittest, Case = None, object

from hand import CAPS, FINGERS, GRIPPERS, JOINTS, SHAPES, THUMB, WRIST, Hand, Refused

CAL = {j: {"closed": v} for j, v in dict(
    index=165, middle=165, ring=165, little=165, swing=100, bend=95).items()}
CAL.update(nod={"pos": -85, "neg": 85}, tilt={"pos": 60, "neg": -60})


class Rig:
    def __init__(self, cal=CAL, on=True, **cfg):
        self.out, self.moving = {}, 0
        self.hand = Hand(self._write, cfg, cal)
        if on:
            self.hand.enable()
            self.run(3)

    def _write(self, ch, deg):
        assert deg is None or 0 <= deg <= 180
        self.out[ch] = deg

    def run(self, seconds, each=None):
        for _ in range(int(seconds * 50 + 0.5)):
            before = dict(self.hand.pos)
            self.hand.tick(0.02)
            n = sum(before[j] != self.hand.pos[j] for j in JOINTS)
            self.moving = max(self.moving, n)
            for j, p in self.hand.pos.items():
                assert abs(p) <= CAPS[j], (j, p)
                assert abs(p - before[j]) <= 120 * 0.02 + 1e-6 or self.hand.waking
            if each:
                each(self.hand)


def refused(fn):
    try:
        fn()
    except Refused as e:
        return str(e)
    raise AssertionError("should have been refused")


class HandTest(Case):
    def test_off_until_a_person_turns_it_on(self):
        r = Rig(on=False)
        for c in ({"do": "grip", "shape": "ball"}, {"do": "enable"}, {"do": "release"}):
            refused(lambda: r.hand.do(c))
        r.run(1)
        assert not r.out
        r.hand.do({"do": "enable"}, person=True)
        r.run(3)
        assert len(r.out) == 8 and None not in r.out.values()

    def test_every_shape_stays_in_range_and_reaches_its_goal(self):
        for shape in SHAPES:
            for firm in (0, 1):
                r = Rig()
                r.hand.do({"do": "grip", "shape": shape, "closed": 1, "firmness": firm, "speed": 1})
                r.run(6)
                assert not r.hand.goals and r.hand.is_closed()
                for j in GRIPPERS:
                    assert 0 <= r.hand.pos[j] <= CAL[j]["closed"]
                assert r.moving <= 4

    def test_changing_shape_opens_first(self):
        r = Rig()
        r.hand.do({"do": "grip", "shape": "fist", "speed": 1})
        r.run(6)
        r.hand.do({"do": "grip", "shape": "pinch", "speed": 1})
        opened = []
        r.run(8, lambda h: opened.append(not h.is_closed()))
        assert any(opened) and r.hand.shape == "pinch" and r.hand.pos["swing"] == 80

    def test_thumb_goes_over_a_fist_last_and_leaves_first(self):
        r = Rig()
        r.hand.do({"do": "grip", "shape": "fist", "speed": 1})

        def thumb_waits(h):
            if any(h.pos[j] for j in THUMB):
                assert all(h.pos[f] == 0.95 * 165 for f in FINGERS)
        r.run(6, thumb_waits)
        r.hand.do({"do": "release", "speed": 1})

        def fingers_wait(h):
            if any(h.pos[f] < 0.95 * 165 for f in FINGERS):
                assert not any(h.pos[j] for j in THUMB)
        r.run(6, fingers_wait)
        assert not r.hand.is_closed()

    def test_hard_grip_eases_and_cannot_be_renewed(self):
        r = Rig()
        r.hand.do({"do": "grip", "shape": "ball", "firmness": 1, "speed": 1})
        r.run(12)
        assert r.hand.hot and r.hand.pos["index"] == 0.5 * 165
        r.hand.do({"do": "grip", "shape": "fist", "firmness": 1, "speed": 1})
        r.run(6)
        assert max(r.hand.pos[f] for f in FINGERS) <= 0.85 * 165 + 1e-6
        r.run(30)
        assert not r.hand.hot

    def test_opens_by_itself_even_if_commands_keep_coming(self):
        r = Rig()
        opened = False
        for _ in range(70):
            r.hand.do({"do": "grip", "shape": "ball", "closed": 0.6})
            r.run(1)
            opened = opened or "by itself" in r.hand.event
        assert opened

    def test_stop_cuts_every_servo_and_the_rest_of_a_sequence(self):
        r = Rig()
        r.hand.do({"do": "play", "steps": [{"do": "grip", "shape": "ball"}, {"do": "wrist", "nod": 20}]})
        r.run(0.5)
        r.hand.do({"do": "stop"})
        r.run(3)
        assert set(r.out.values()) == {None} and len(r.out) == 8
        assert not r.hand.steps
        refused(lambda: r.hand.do({"do": "grip", "shape": "ball"}))

    def test_bad_commands_change_nothing(self):
        r = Rig()
        before = dict(r.out)
        nan = float("nan")
        for c in (None, [], {}, {"do": "servo", "angle": 90}, {"do": "grip"},
                  {"do": "grip", "shape": []}, {"do": "grip", "shape": "ball", "closed": 1.1},
                  {"do": "grip", "shape": "ball", "closed": nan},
                  {"do": "grip", "shape": "ball", "closed": True},
                  {"do": "grip", "shape": "ball", "speed": "1"},
                  {"do": "wrist"}, {"do": "wrist", "nod": 41}, {"do": "wrist", "tilt": -21},
                  {"do": "play", "steps": []}, {"do": "play", "steps": [{"do": "wait", "s": 11}]},
                  {"do": "play", "steps": [{"do": "stop"}]},
                  {"do": "play", "steps": [{"do": "play", "steps": []}]},
                  {"do": "play", "steps": [{"do": "release"}] * 51},
                  {"do": "play", "steps": [{"do": "release"}, {"do": "wrist", "nod": 99}]},
                  {"do": "jog", "joint": "index", "step": 5}, {"do": "park"}):
            refused(lambda: r.hand.do(c))
        r.run(1)
        assert r.out == before

    def test_sequence_runs_in_order(self):
        r = Rig()
        r.hand.do({"do": "play", "steps": [
            {"do": "wrist", "nod": 20, "speed": 1}, {"do": "wait", "s": 1},
            {"do": "grip", "shape": "pinch", "speed": 1}, {"do": "release", "speed": 1}]})
        seen = []
        r.run(12, lambda h: seen.append((h.pos["nod"], h.is_closed())))
        closed = [i for i, s in enumerate(seen) if s[1]]
        there = [i for i, s in enumerate(seen) if s[0] == -42.5]
        assert closed[0] - there[0] >= 49 and not seen[-1][1]

    def follow(self, r, seconds, each=None, **share):
        for _ in range(int(seconds * 10)):
            r.hand.do(dict(share, do="follow"))
            r.run(0.1, each)

    def test_live_following_reaches_and_freezes_without_new_commands(self):
        r = Rig()
        self.follow(r, 3, index=0.5, swing=0.8, bend=0.2, nod=20)
        assert abs(r.hand.pos["index"] - 82.5) < 1.5 and r.hand.pos["nod"] == -42.5
        assert r.moving <= 4
        r.hand.do({"do": "follow", "index": 1, "nod": -40})
        r.run(0.5)
        held = dict(r.hand.pos)
        assert not r.hand.status()["following"] and held["index"] < 165
        r.run(2)
        assert r.hand.pos == held

    def test_live_thumb_never_gets_trapped(self):
        r = Rig()
        fist = dict(index=1, middle=1, ring=1, little=1, swing=0.5, bend=0.7)

        def closing(h):
            if h.pos["swing"] > 0:
                assert all(h.pos[f] >= 165 - 15 - 3 for f in FINGERS)
        self.follow(r, 5, closing, **fist)
        assert r.hand.pos["swing"] > 45

        def opening(h):
            if any(h.pos[f] < 140 for f in FINGERS):
                assert h.pos["swing"] <= 18 and h.pos["bend"] <= 18
        self.follow(r, 5, opening)
        assert not r.hand.is_closed()

    def test_live_grip_rests_and_needs_an_open_hand_to_resume(self):
        r = Rig()
        self.follow(r, 14, index=1, middle=1, ring=1, little=1)
        assert r.hand.hot and r.hand.pos["index"] <= 0.85 * 165 + 1.5
        why = None
        for _ in range(600):
            try:
                self.follow(r, 0.1, index=1)
            except Refused as e:
                why = str(e)
                r.run(0.1)
        assert "Open your own hand" in why and not r.hand.is_closed()
        self.follow(r, 1)
        self.follow(r, 2, index=0.5)
        assert r.hand.is_closed()

    def test_other_commands_take_over_from_live(self):
        r = Rig()
        self.follow(r, 2, index=0.6)
        r.hand.do({"do": "grip", "shape": "pinch", "speed": 1})
        r.run(5)
        assert r.hand.pos["swing"] == 80
        self.follow(r, 1, index=0.6)
        r.hand.do({"do": "stop"})
        r.run(1)
        assert set(r.out.values()) == {None}
        refused(lambda: self.follow(r, 0.1, index=0.6))
        for bad in ({"index": 1.2}, {"index": None}, {"nod": 50}, {"swing": float("nan")}):
            refused(lambda: Rig().hand.do(dict(bad, do="follow")))

    def test_wrist_follows_its_marked_directions(self):
        r = Rig()
        r.hand.do({"do": "wrist", "nod": 40, "tilt": -20, "speed": 1})
        r.run(3)
        assert r.hand.pos["nod"] == -85 and r.hand.pos["tilt"] == -60
        assert r.hand.status()["wrist"] == {"nod": 40, "tilt": -20}

    def test_swing_takes_up_the_bend_line(self):
        r = Rig()
        r.hand.pos["swing"] = 90
        assert r.hand.servo_angle("bend") == 175 - 30

    def test_broken_board_turns_the_hand_off(self):
        r = Rig()
        r.hand.do({"do": "grip", "shape": "ball"})

        def fail(ch, deg):
            raise OSError
        r.hand.write = fail
        r.run(0.1)
        assert r.hand.state == "off" and "Cut the servo power" in r.hand.event

    def test_setup_from_nothing(self):
        saved = {}
        r = Rig(cal=None, on=False)
        h = r.hand
        h.save = saved.update
        do = lambda **c: h.do(c, person=True)
        refused(lambda: do(do="park"))
        h.open_setup()
        refused(lambda: do(do="jog", joint="index", step=5))
        refused(lambda: h.do({"do": "park"}))
        do(do="park")
        r.run(3)
        for j in GRIPPERS:
            for _ in range(18):
                do(do="jog", joint=j, step=5)
            do(do="mark", joint=j)
            refused(lambda: do(do="jog", joint="nod", step=5))
            r.run(4)
        for j in WRIST:
            for end, step in (("pos", 5), ("neg", -5)):
                for _ in range(10):
                    do(do="jog", joint=j, step=step)
                if end == "neg":
                    do(do="mark", joint=j, end=end)
                else:
                    do(do="mark", joint=j, end=end)
                r.run(4)
        assert saved["index"] == {"closed": 87} and saved["nod"] == {"pos": 47, "neg": -47}
        for _ in range(60):
            do(do="jog", joint="tilt", step=5)
        assert h.pos["tilt"] == 65
        do(do="enable")
        assert h.state == "ready"
        r.run(3)
        do(do="grip", shape="ball")

    def test_uncalibrated_hand_will_not_grip(self):
        r = Rig(cal={"index": {"closed": 165}})
        assert "setup" in refused(lambda: r.hand.do({"do": "grip", "shape": "ball"}))
        r = Rig(cal={"index": {"closed": 999}, "nod": 3, "x": {}})
        assert "setup" in refused(lambda: r.hand.do({"do": "grip", "shape": "ball"}))


if unittest is None:
    case = HandTest()
    names = [n for n in dir(case) if n.startswith("test_")]
    for n in names:
        getattr(case, n)()
    print("MicroPython: %d tests passed" % len(names))
elif __name__ == "__main__":
    unittest.main()
