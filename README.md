# Open Arm

A bionic hand and forearm that you can mostly 3D print, built as an open platform for exploring prosthetics, robotics and brain-computer interfaces.

The aim is an arm that anyone with a 3D printer and a few electronic parts can make, with shapes that borrow from nature: material only where the load goes, and joints that flex instead of hinging on pins.

![The full arm, with its covers on and with them off](docs/images/arm.jpg)

*Rendered from the current design files, with the covers on and off. The tendon lines and wiring aren't shown.*

## How it works

- **Fingers:** rigid printed bones slide onto one flexible TPU spine. The spine is printed bent back, so it springs the finger open again.
- **Tendons:** one braided line closes each finger. Six servos in the forearm drive the fingers and thumb, and two more nod and tilt the wrist.
- **Frame:** the palm, base and forearm were shaped by topology optimisation, then smoothed. The forearm is three slices that print lying flat and bolt together.

![The hand open, pinching and gripping](docs/images/hand-poses.jpg)

*Three poses of the 3D model: relaxed, pinch and grip.*

![The arm taken apart](docs/images/arm-exploded.jpg)

*From the front (left) to the back: covers, front slice, finger servos and spools, middle slice, wrist servos and back slice. The hand sits on top and the base below.*

### Why the spine is TPU

![A finger closing, springing open, then leaning sideways](docs/images/finger-spring-flex.gif)

Each finger's joints are one flexible strip of TPU, not hinge pins. That does two jobs:

- **It springs the finger open.** The spine is printed bent back, and the bones stop it at straight, so its springs are always loaded. One line closes the finger, and the spine opens it again without a second line.
- **It gives sideways.** A pin only turns one way. The spine can also lean and twist a little, so a partly curled finger can settle against an uneven object.

![The spine as printed, the finger held straight, curled, and leaning sideways](docs/images/finger-spring-flex.jpg)

A straight finger stays firm, because its bones rest against each other at the back. As it curls, gaps open there and the sideways movement appears. At the curl shown, the 3D model has room to lean about 17° each way before the bones touch. By hand calculation, that takes a push of very roughly 2 N (200 g) at the fingertip. It hasn't been measured on a printed finger.

## Status

This is a work-in-progress prototype. **It isn't a medical device and hasn't been tested on a person.** All strength figures are rough simulated estimates for short loads and well-bonded prints. Have someone qualified review the design before you rely on it.

| Part | State |
|---|---|
| Fingers, thumb, wrist ring | Designed, with print plates ready |
| Palm | Designed, in one piece. Simulation estimates about 2.0× strength at a full grip, which only just meets the target of 2, so there's no spare margin. A badly bonded print could fall to about 0.9×, so start with light grips. The weakest spot is by the middle finger's socket. It needs a lot of support when it prints. |
| Palm, split in three | **Work in progress for the next iteration.** Three flatter slices that need about a quarter of the supported area. It's estimated at 1.93× at a full grip, just under the target of 2. |
| Forearm, in three slices | **Ready for a trial print. Nothing has been load-tested.** With all six finger servos stalled, simulation estimates about 2.2× for the front slice alone and about 2.7× for all three bolted together. That second run used an earlier version of the slices and also gave a failing buckling result, 0.42×, blamed on thin leftover skins that have since been removed. It crashed on the cleaned slices, so the current buckling figure, about 10×, and the joining screws are hand calculations. Start with light loads. |
| Control software | First version: phone page, Quest headset and AI agent connection. Tested on a simulated hand, not on a real one yet. See [Control the hand](docs/CONTROL.md). |

![The forearm with its covers off](docs/images/forearm-inside.jpg)

*The three-slice forearm with its covers off. Six servos pull the fingers and thumb, and two on the side move the wrist.*

## What's here

| Folder | Contents |
|---|---|
| [`hardware/hand`](hardware/hand) | The full arm, from base to fingertips: editable source and STL files |
| [`hardware/palm-split`](hardware/palm-split) | The next iteration's three-slice palm, a work in progress |
| [`hardware/finger-trial`](hardware/finger-trial) | A single finger on a bench block, for testing the spring |
| [`print-plates`](print-plates) | 3MF plates with print settings, for Bambu Studio and similar slicers |
| [`software`](software) | The controller for the ESP32, a simulated hand, and the Quest and AI agent connections |
| [`docs`](docs) | [Build guide](docs/BUILD.md), [parts list](docs/PARTS.md), [control guide](docs/CONTROL.md) and images |

[`hardware/README.md`](hardware/README.md) explains the file formats and which STL is which.

## Printing

- Designed around a 256 × 256 × 250 mm printer.
- Print the structural parts solid. Anything below 100 % infill uses **gyroid**, never a crisscross pattern.
- Start with [one trial finger](docs/BUILD.md#first-a-trial-finger) before you print the rest.

## Safety

- Never run it with a cover off. Keep fingers, hair and sleeves away from the spools, wrist and hand while it's powered.
- Fix the base to a bench. It can tip over when it's loose.
- PLA softens near 55 °C, and a stalled servo gets hotter than that. Ease off within a few seconds of a full grip.

## License

- **Hardware designs and docs:** [CERN-OHL-S v2](LICENSES/CERN-OHL-S-2.0.txt). You can make, change and sell the arm, but if you distribute a changed version, you must share its design files under the same license.
- **Code:** [Apache 2.0](LICENSES/Apache-2.0.txt).

[LICENSE.md](LICENSE.md) says exactly what each one covers.
