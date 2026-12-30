# Open Grasp

A bionic hand and forearm that you can mostly 3D print, built as an open platform for exploring prosthetics, robotics and brain-computer interfaces.

The aim is an arm that anyone with a 3D printer and a few electronic parts can make, with shapes that borrow from nature: material only where the load goes, and joints that flex instead of hinging on pins.

![The unibody arm with its covers on, and the split arm with its covers off](docs/images/arm.jpg)

*Left: the unibody version with its covers on. Right: the split version with its covers off. Rendered from the design files, without the tendon lines and wiring.*

**This is a work-in-progress prototype.** It isn't a medical device, it hasn't been tested on a person, and nothing has been load-tested. All strength figures here are computer estimates. Have someone qualified review the design before you rely on it.

**Quick links:** [Choose a version](#choose-a-version) · [Download](#download) · [How it works](#how-it-works) · [Status](#status) · [For AI agents](#for-ai-agents) · [Safety](#safety)

## Choose a version

The arm comes in two versions. The fingers, wrist, electronics and movement are the same. Only the palm, forearm and covers differ.

![The one-piece palm and forearm on the left, and the three-slice palm and forearm on the right](docs/images/versions.jpg)

*Left: unibody. Right: split, with its joining screws.*

| | [**Unibody**](hardware/unibody) | [**Split**](hardware/split) |
|---|---|---|
| Palm and forearm | One piece each | Three flat slices each, bolted together |
| Pick it if you want | Fewer parts, fewer screws and less assembly | Easier printing, with little support to remove |
| How they print | Standing up, 104 and 242 mm tall, with heavy tree supports | Lying flat, 31 mm tall at most, with small supports |
| Support under the palm | About 1,300 mm² | About 340 mm² |
| If a print fails | You reprint the whole palm or forearm | You reprint one slice |
| Screws in the arm | 93 | 105 |
| M3 heat-set inserts | 46 | 58 |
| Plastic in the parts, before supports | About 620 g | About 635 g |
| Palm strength at a full grip (target 2×) | About 2.0×, or 0.92× if the layers bond badly | At most 1.93×, just under the target |
| Forearm strength, all finger servos stalled | About 2.3× | About 2.2× for the front slice alone |

### Why there are two

The palm and forearm were first designed as single pieces. Their branching shapes put material only where the load goes, but they have to print standing up, and much of the plastic and time goes into supports that you then throw away.

Slicing them flat fixes that. Each slice has one flat face to lie on, so it needs far less support and prints as a short part instead of a tall one. It also turns the layers so they run along the arm instead of across it. Printed parts are weakest between layers, so this makes a poor print less likely to snap.

The price is assembly: the split version needs 12 more screws and 12 more inserts, and its strength also depends on those joints.

By the estimates so far, slicing doesn't change the strength much. Neither version is clearly stronger, so the choice is about how you'd rather spend your time: removing supports, or fitting screws. That's why both are here.

**If you're unsure,** choose split if your printer struggles with tall parts or supports. Choose unibody if you want the fewest pieces and have a printer at least 250 mm tall that handles tree supports well.

Each version's README has its full strength estimates and what they leave out: [unibody](hardware/unibody/README.md#estimated-strength), [split](hardware/split/README.md#estimated-strength).

## Download

Each version's folder is complete, so you only need one. The repository is still named Open-Arm, the project's earlier name.

- **Without Git:** choose **Code**, then **Download ZIP**, on the [GitHub page](https://github.com/r-shar99/Open-Arm). Open `hardware/unibody` or `hardware/split`.
- **With Git, only the version you want:**

  ```sh
  git clone --filter=blob:none --sparse https://github.com/r-shar99/Open-Arm.git
  cd Open-Arm
  git sparse-checkout set docs hardware/split   # or hardware/unibody
  ```

Then follow the build guide: [unibody](hardware/unibody/BUILD.md) or [split](hardware/split/BUILD.md). Start by printing one trial finger, before the rest.

You'll need a printer with room for 256 × 256 × 250 mm, PLA or PETG, a little TPU 95A, eight MG996R servos and the parts in the list: [unibody](hardware/unibody/PARTS.md) or [split](hardware/split/PARTS.md).

## How it works

- **Fingers:** rigid printed bones slide onto one flexible TPU spine. The spine is printed bent back, so it springs the finger open again.
- **Tendons:** one braided line closes each finger. Six servos in the forearm drive the fingers and thumb, and two more nod and tilt the wrist.
- **Frame:** the palm, base and forearm were shaped by topology optimisation, then smoothed.

![The hand open, pinching and gripping](docs/images/hand-poses.jpg)

*Three poses of the 3D model: relaxed, pinch and grip.*

![The split version taken apart](docs/images/arm-exploded.jpg)

*The split version, from the front (left) to the back: covers, front slice, finger servos and spools, middle slice, wrist servos and back slice. The palm's three slices are above.*

### Why the spine is TPU

![A finger closing, springing open, then leaning sideways](docs/images/finger-spring-flex.gif)

Each finger's joints are one flexible strip of TPU, not hinge pins. That does two jobs:

- **It springs the finger open.** The spine is printed bent back, and the bones stop it at straight, so its springs are always loaded. One line closes the finger, and the spine opens it again without a second line.
- **It gives sideways.** A pin only turns one way. The spine can also lean and twist a little, so a partly curled finger can settle against an uneven object.

![The spine as printed, the finger held straight, curled, and leaning sideways](docs/images/finger-spring-flex.jpg)

A straight finger stays firm, because its bones rest against each other at the back. As it curls, gaps open there and the sideways movement appears. At the curl shown, the 3D model has room to lean about 17° each way before the bones touch. By hand calculation, that takes a push of very roughly 2 N (200 g) at the fingertip. It hasn't been measured on a printed finger.

## Status

| Part | State |
|---|---|
| Fingers, thumb, wrist | Designed, with print plates ready |
| Unibody palm and forearm | Designed, with print plates ready. The palm only just meets its strength target. |
| Split palm and forearm | Designed, with print plates ready for a trial. The palm is just under its strength target, and the last simulation of the bolted forearm hasn't been completed. |
| Load tests | None yet, on either version |
| Control software | First version: phone page, Quest headset and AI agent connection, plus a simulator you use with bare hands on a Quest. It has only driven simulated hands, not a real one yet. See [Control the hand](docs/CONTROL.md). |

## What's here

| Folder | Contents |
|---|---|
| [`hardware/unibody`](hardware/unibody) | The complete unibody version: build guide, parts list, print plates, STL and source files |
| [`hardware/split`](hardware/split) | The complete split version, laid out the same way |
| [`hardware/finger-trial`](hardware/finger-trial) | A single finger on a bench block, for testing the spring |
| [`software`](software) | The controller for the ESP32, the Quest simulator, and the Quest and AI agent connections |
| [`docs/CONTROL.md`](docs/CONTROL.md) | How to set up and use the controller and simulator |
| [`docs/images`](docs/images) | Renders |

[`hardware/README.md`](hardware/README.md) explains the file formats.

## For AI agents

This section is for coding assistants and other agents that pull this project into their own environment. It's also a fair summary for people.

**Start here**

1. Ask your user which version they want, unless they've said. Use [the comparison](#choose-a-version) to help them choose. Don't default silently.
2. Read [`hardware/manifest.json`](hardware/manifest.json). It lists every printed part and fastener for both versions, with counts, material, infill, orientation, supports, sizes and volumes.
3. Work inside one version's folder. Both have the same layout:

```text
hardware/<unibody|split>/
  README.md      what to print, and strength estimates
  BUILD.md       printing and assembly steps, in order
  PARTS.md       everything to buy
  print-plates/  3MF, turned for printing, with settings, and labelled guides
  stl/           binary STL, not turned for printing
  stl/model-only/  never print these
  source/        .part and .asm (text CAD), .test (load cases), .tab (JSON)
```

The controller is in `software/`, and [`docs/CONTROL.md`](docs/CONTROL.md) explains it:

```text
software/
  board/   MicroPython for the ESP32. hand.py holds every movement limit
  agent/   simulated hand, and the MCP server that agents use
  quest/   live control from a Quest headset
  sim/     Quest simulator. model.bin is built from hardware/split by build_model.py
  tests/   python -m unittest discover software/tests
```

**Facts to rely on**

- Lengths are in millimetres. Z points up along the arm, and the palm faces −Y.
- Each STL is in its own part's coordinates, so loading them all together doesn't give you an assembled arm. `source/main.asm` says where each part goes.
- `palm`, `forearm`, `front_guard` and `wrist_guard` exist only in unibody. `palm_front`, `palm_middle`, `palm_back`, `front_slice`, `middle_slice`, `back_slice`, `front_cover` and `wrist_cover` exist only in split. Every other printed file is identical in both, so make a change to a shared part in both folders.
- The `.part` and `.asm` files belong to the Claude 3D Builds tool. If you don't have it, treat the STL files as the geometry. A sculpted part imports its mesh by file name, so put that STL beside the `.part` file.

**Rules**

- Below 100 % infill, use gyroid. Never use a grid or crisscross pattern.
- Quote strength figures as simulated estimates, with their conditions. Never describe the arm as tested, certified, medical or safe.
- Don't enlarge the holes in the covers. They keep fingertips off the turning spools.
- If you change geometry, the strength estimates no longer apply. Say so.
- If you change parts, counts or files, update `manifest.json`, that version's README, `BUILD.md` and `PARTS.md`, and this README, in the same change.

## Safety

- Never run it with a cover off. Keep fingers, hair and sleeves away from the spools, wrist and hand while it's powered.
- Fix the base to a bench. It can tip over when it's loose.
- PLA softens near 55 °C, and a stalled servo gets hotter than that. Ease off within a few seconds of a full grip.
- Start with light grips. Neither palm has spare strength at a full grip.

## License

- **Hardware designs and docs:** [CERN-OHL-S v2](LICENSES/CERN-OHL-S-2.0.txt). You can make, change and sell the arm, but if you distribute a changed version, you must share its design files under the same license.
- **Code:** [Apache 2.0](LICENSES/Apache-2.0.txt).

[LICENSE.md](LICENSE.md) says exactly what each one covers.
