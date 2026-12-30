# SPDX-License-Identifier: Apache-2.0
"""Runs the web server and the agent's MCP server together against a pretend hand."""
import asyncio
import json
import sys
import tempfile
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "agent"))
try:
    import open_grasp_mcp as agent
except ImportError:
    agent = None
import simulator


@unittest.skipIf(agent is None, "needs: pip install -r software/agent/requirements.txt")
class AgentTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.hand = simulator.make_hand()
        self.server = await asyncio.start_server(
            simulator.Server(self.hand, ROOT / "board" / "index.html").client, "127.0.0.1", 0)
        self.url = "http://127.0.0.1:%d" % self.server.sockets[0].getsockname()[1]
        agent.link = agent.Web(self.url)
        self.tmp = tempfile.TemporaryDirectory()
        agent.skills_dir = Path(self.tmp.name)

    async def asyncTearDown(self):
        self.server.close()
        self.tmp.cleanup()

    async def tool(self, tool, **args):
        def call():
            return asyncio.run(agent.mcp.call_tool(tool, args))
        return await asyncio.to_thread(call)

    async def refused(self, tool, words, **args):
        with self.assertRaises(Exception) as e:
            await self.tool(tool, **args)
        self.assertIn(words, str(e.exception))

    def run_hand(self, seconds):
        for _ in range(int(seconds * 50)):
            self.hand.tick(0.02)

    async def test_agent_cannot_turn_it_on_or_reach_servos(self):
        names = {t.name for t in await agent.mcp.list_tools()}
        self.assertFalse(names & {"enable", "jog", "mark", "park", "flip"})
        await self.refused("grip", "person has to turn it on", shape="ball")
        self.assertEqual(self.hand.servos, {})

    async def test_grip_skill_and_stop(self):
        self.hand.enable()
        self.run_hand(3)
        await self.tool("grip", shape="pinch", closed=0.5)
        self.assertEqual(self.hand.shape, "pinch")
        steps = [{"do": "grip", "shape": "ball", "closed": 0.6}, {"do": "release"}]
        await self.refused("save_skill", "Step 1", name="bad", purpose="x",
                           steps=[{"do": "grip", "shape": "claw"}])
        await self.refused("save_skill", "lowercase", name="../x", purpose="x", steps=steps)
        await self.tool("save_skill", name="hold-ball", purpose="Hold a ball", steps=steps)
        await self.tool("run_skill", name="hold-ball")
        self.run_hand(4)
        self.assertEqual(self.hand.shape, "ball")
        await self.tool("stop")
        self.assertEqual(set(self.hand.servos.values()), {None})

    async def test_other_websites_are_refused(self):
        def post(headers):
            req = urllib.request.Request(self.url + "/api/do", b'{"do":"enable"}', headers)
            try:
                return urllib.request.urlopen(req).status
            except urllib.error.HTTPError as e:
                return e.code
        self.assertEqual(await asyncio.to_thread(post, {}), 403)
        self.assertEqual(await asyncio.to_thread(post, {"X-Open-Grasp": "page", "Host": "evil.example"}), 403)
        self.assertEqual(self.hand.state, "off")
        self.assertEqual(await asyncio.to_thread(post, {"X-Open-Grasp": "page"}), 200)
        self.assertEqual(self.hand.state, "ready")


if __name__ == "__main__":
    unittest.main()
