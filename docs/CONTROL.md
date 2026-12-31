# Control the hand

The ESP32 runs a small controller that you use from a phone, a computer, a Quest headset or an AI agent. They all send the same commands, such as "pinch, half closed". The controller turns those into servo angles and enforces the limits.

> **This hasn't run on a real hand yet.** It's tested on a simulated one. Do the first power-up with the finger lines off the spools.

<img src="images/controller-page.png" width="300" alt="The controller's phone page, with grip shapes, sliders and a stop button">

## Try it without a hand

You need Python 3.10 or later.

```
python software/agent/simulator.py
```

Open http://localhost:8080. Add `--setup` to practise setup. It runs the same limits and page as the ESP32, but knows nothing about contact, friction or strength.

## Put it on the ESP32

You need an ESP32 or ESP32-S3 board. An Arduino Uno or Nano won't run this.

1. Install MicroPython on the board. Follow the steps on the page for [ESP32](https://micropython.org/download/ESP32_GENERIC/) or [ESP32-S3](https://micropython.org/download/ESP32_GENERIC_S3/). If your ESP32-S3 board has 8 MB of PSRAM, such as an N8R8 or N16R8, choose the "Support for Octal-SPIRAM" version.
2. Install the copying tool: `pip install mpremote`
3. Optional: copy `config.example.json` to `config.json` in `software/board`, and fill in your Wi-Fi name and password. Without it, the hand makes its own network.
4. From `software/board`, copy the files over and restart:

   ```
   mpremote cp hand.py pca9685.py server.py main.py index.html :
   mpremote cp config.json :        # only if you made one
   mpremote reset
   ```
5. Run `mpremote` to see the address, and the password of the hand's own network if it made one. `Ctrl-]` leaves it.

Wire the servo board like this. Servo power goes to its screw terminal, never through the ESP32.

| Servo board | ESP32 | ESP32-S3 |
|---|---|---|
| VCC | 3V3 | 3V3 |
| GND | GND | GND |
| SDA | 21 | 8 |
| SCL | 22 | 9 |

For other pins, set `sda` and `scl` in `config.json`. You can also wire the servo board's OE to a spare pin and set `oe_pin`, so the servos stay off while the ESP32 starts.

## Set it up

Do this at the steps "Park the servos" and "Fix it down and set the travel" of the build guide ([unibody](../hardware/unibody/BUILD.md) or [split](../hardware/split/BUILD.md)). Keep a switch for the servo power within reach.

1. Hold the board's BOOT button for 3 seconds. The page changes to Setup.
2. **Before fitting the spools,** press **Park all servos**.
3. Choose a finger and press **+ 5°** a few times. Check that it turns the way that "Park the servos" says. If not, press **Turns the wrong way**, then park again. Do this for all six finger and thumb servos. Clones can differ.
4. Park, press **Stop**, switch off the servo power, and fit the spools and lines.
5. Open Setup and park again. For each finger and thumb joint, step it until it stops, then press **Save as closed**. It backs off 3 degrees and returns.
6. For the wrist, step one way and save it as forward, back, left or right, whichever way it moved. Then do the other end.
7. Press **Finish setup**. This turns the hand on.

Never step past the point where a joint stops. A stalled servo overheats and can snap a line.

## Use it

Tap BOOT, or press **Turn on**, to start. Every servo moves to open and straight, one at a time. Tap BOOT again, or press **Stop**, to cut the signal to all of them.

**Stop drops whatever the hand holds.** It relies on the servos going limp when their signal ends. Most MG996R servos do, but some hold their last position, so check yours. The switch on the servo power is the real emergency stop.

The controller always:

- keeps every joint inside its saved travel
- moves at most four servos at once, to spare the power supply
- opens the hand before changing grip, so the thumb doesn't get trapped
- eases off a hard grip after 8 seconds, then makes the servos rest
- opens the hand after 60 seconds closed

`strain_s` and `hold_s` in `config.json` change the last two. The servos send nothing back, so the controller can't feel an object or tell whether a servo has stalled. If the hand is blocked by something large, let go sooner.

Anyone on the same Wi-Fi can open the page and move the hand. Use the hand's own network if you share yours.

## Try it on a Quest, with no arm

<img src="images/quest-simulator.png" width="500" alt="The simulated arm over the colour-sorting level, seen from the headset">

The simulator puts the hand over your own. Move and close your bare hand, and it follows at the real servos' speed. It needs no controllers, computer or arm.

1. In the Quest's browser, open [the simulator](https://r-shar99.github.io/Open-Grasp/software/sim/).
2. Press **Start in the headset**, and allow hand tracking if it asks.
3. Hold up your right hand. For your left, choose it on the page first.

There are seven levels: clear the table, sort by colour, build a tower, stand cans up, fill a cup, press lit buttons with one finger, and catch things off a moving belt. Finishing one starts the next, and the page keeps your best times. To repeat or skip a level in the headset, hold a fingertip on the red **Again** or **Next level** pad beside the table.

On a computer, the same page works with a mouse: click to grab, scroll to turn, and click again to put down. WebXR needs a secure page, so to host your own copy, turn on GitHub Pages for the repository's root folder and open `software/sim/`.

It's a basic simulator. The thumb stops against the fingers and palm, and every digit stops against what it touches. Holding is simplified: an object stays put once two sides of it are held, so it says nothing about grip strength or slipping. The arm floats where yours is, and the forearm's direction is a guess, because the headset can't see your elbow. When the hand's shape changes, run `software/sim/build_model.py` and check the sizes in `robot.js`. To add a level, add an entry to `levels.js`.

## Drive the real hand with a Quest

Your fingers, thumb and wrist drive the hand's, live. It uses the Quest's own browser, so there's no app to install. Your computer passes the movements on, because the browser only allows hand tracking on a secure page and the ESP32 can't serve one.

> **This hasn't been tried on a real headset yet,** only an emulated one. Try it with the simulated hand first.

1. On your computer, with the headset on the same Wi-Fi:

   ```
   pip install -r software/quest/requirements.txt
   python software/quest/quest.py --url http://opengrasp.local
   ```

   Use `--port /dev/ttyUSB0` if the hand is on USB, or `--url http://localhost:8080` for the simulated hand.
2. In the Quest's browser, open the address that it prints. The browser warns about the certificate because your computer made it itself. Go ahead, then enter the code.
3. Press **Turn the hand on**, then **Start in the headset**. You should see the room, with a small panel that shows what the hand is doing.

| To | Hands | Touch controllers |
|---|---|---|
| Move | Pinch and hold with your other hand | Hold the other controller's grip button |
| Freeze | Let go | Let go |
| Pinch, or make a fist | Do it yourself | Trigger, or grip |
| Bend the wrist | Bend yours, from where it was when you pinched | Stick |
| Stop | Fist with your other hand | A, B, X or Y |

Keep your other palm facing away from you when you pinch. The Quest uses a palm-up pinch for its own menu.

The hand also freezes if the headset loses sight of your hand, you open the Quest menu, or the connection drops for 0.4 seconds. All the limits above still apply. After it opens to rest, open your own hand to carry on.

If your computer can't be reached over Wi-Fi, connect the headset by USB with developer mode on, add `--cable`, and follow what it prints.

## Let an AI agent use it

The agent runs on your computer and reaches the hand over Wi-Fi or USB, using the Model Context Protocol (MCP).

```
pip install -r software/agent/requirements.txt
```

Then add it to your agent. For Claude Code, from this folder:

```
claude mcp add open-grasp -- python "$PWD/software/agent/open_grasp_mcp.py" --url http://opengrasp.local
```

Use `--port /dev/ttyUSB0` for USB, or `--url http://localhost:8080` for the simulated hand. If `opengrasp.local` doesn't open, use the address that the board printed.

The agent can choose grips, move the wrist, open and stop. It can also rehearse a sequence on a simulated hand, run it, and save it as a skill to replay later without working it out again. Skills are kept in `~/.open-grasp/skills`.

It has no tool for turning the hand on, setting travel or sending servo angles. Those are for a person. That prevents mistakes, but it isn't a security lock: an agent that can run other commands on your computer could reach the page itself.

## Commands

Send one JSON object per line over USB, or post it to `/api/do` with the header `X-Open-Grasp: agent`.

| Command | Values |
|---|---|
| `{"do": "grip", "shape": "pinch", "closed": 0.5, "firmness": 0, "speed": 0.5}` | `shape`: pinch, middle_pinch, ball, fist, point. `closed` and `firmness`: 0 to 1. `speed`: 0.1 to 1 |
| `{"do": "wrist", "nod": 10, "tilt": 0}` | `nod`: −40 to 40. `tilt`: −20 to 20 |
| `{"do": "follow", "index": 0.5, "swing": 0.8, "nod": 10}` | Live control. `index`, `middle`, `ring`, `little`, `swing`, `bend`: 0 to 1, open if left out. Send it at least every 0.4 seconds, or the hand freezes |
| `{"do": "release"}` | Opens the hand |
| `{"do": "play", "steps": [...]}` | Up to 50 of the above, or `{"do": "wait", "s": 2}` |
| `{"do": "stop"}` | Cuts every servo's signal |
| `{"do": "status"}`, `{"do": "describe"}` | What it's doing, and what it can do |

Firmness means a little extra travel, not a measured force.

## Test the code

```
python -m unittest discover software/tests
```
