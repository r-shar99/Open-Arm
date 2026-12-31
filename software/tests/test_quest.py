# SPDX-License-Identifier: Apache-2.0
"""Checks what the headset's bridge lets through to the hand."""
import json
import sys
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "quest"))
try:
    import quest
except ImportError:
    quest = None


class FakeLink:
    def __init__(self):
        self.sent = []

    def send(self, cmd):
        self.sent.append(cmd)
        if cmd["do"] == "follow":
            raise quest.LinkError("Turn the hand on first")
        return {"state": "off"}


@unittest.skipIf(quest is None, "needs: pip install -r software/quest/requirements.txt")
class QuestTest(unittest.TestCase):
    def setUp(self):
        self.link = FakeLink()
        self.server = quest.make_server(self.link, "127.0.0.1", 0, "123456")
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()

    def post(self, cmd, code="123456"):
        req = urllib.request.Request("http://127.0.0.1:%d/do" % self.server.server_port,
                                     json.dumps(cmd).encode(), {"X-Code": code} if code else {})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.load(r)
        except urllib.error.HTTPError as e:
            return e.code, json.load(e)

    def test_only_live_control_with_the_code_gets_through(self):
        self.assertEqual(self.post({"do": "stop"}, None)[0], 403)
        self.assertEqual(self.post({"do": "stop"}, "000000")[0], 403)
        self.assertEqual(self.post({"do": "jog", "joint": "index", "by": 5})[0], 400)
        self.assertEqual(self.post([])[0], 400)
        self.assertEqual(self.link.sent, [])
        self.assertEqual(self.post({"do": "stop"}), (200, {"state": "off"}))
        self.assertEqual(self.post({"do": "follow"}), (409, {"error": "Turn the hand on first"}))

    def test_guessing_the_code_locks_it(self):
        for _ in range(quest.MAX_WRONG):
            self.post({"do": "status"}, "999999")
        self.assertIn("Restart", self.post({"do": "status"})[1]["error"])


if __name__ == "__main__":
    unittest.main()
