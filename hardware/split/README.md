# Split version

The palm is three slices and the forearm is three slices. They print lying flat and bolt together. Everything needed to build this version is in this folder.

- [Build guide](BUILD.md)
- [Parts list](PARTS.md)
- [`print-plates`](print-plates): 3MF files, turned and set up for printing, with labelled guides to [the finger pieces](print-plates/finger-pieces-labeled.png) and [the spines](print-plates/spines-labeled.png)
- [`stl`](stl): the meshes on their own
- [`source`](source): the editable design files

Not sure which version you want? [Compare them](../../README.md#choose-a-version).

![The split forearm with its covers off](../../docs/images/forearm-inside.jpg)

*The split forearm with its covers off. Six servos pull the fingers and thumb, and two on the side move the wrist.*

## Good to know before you print

- The tallest slice is 31 mm. The two covers are the only tall parts: they stand on a thin edge, 105 to 109 mm tall, so keep the 8 mm brim.
- The palm slices need about 340 mm² of support in total, a quarter of what the one-piece palm needs. The forearm slices need about 300 mm².
- It takes 12 more screws and 12 more heat-set inserts than the unibody version: five M3 × 25 and five inserts for the palm, seven M3 × 30 and seven inserts for the forearm.
- If one slice fails, you only reprint that slice.

## Estimated strength

These are computer estimates for solid, well-bonded PLA under short loads. **Nothing has been load-tested.**

| Check | Estimate |
|---|---|
| Palm at a full grip, 110 N on each finger's line | At most 1.93×, **just under the target of 2**. The pocket for the middle finger needs thickening in a later revision. |
| Forearm with all six finger servos stalled | About 2.2× for the front slice alone. About 2.7× for all three bolted together, on an earlier version of the slices. That same run gave a failing buckling result, 0.42×, blamed on thin leftover skins that have since been removed. The run on the current slices crashed, so it hasn't been confirmed. |
| Forearm buckling, same load | About 10×, by hand calculation |
| Forearm movement, same load | About 1.3 mm |
| Screws joining the forearm slices | About 110 N each, by hand calculation |

"2×" means the part is estimated to be twice as strong as that load needs. Start with light grips.

The three-slice palm hasn't been built into a real arm yet. In the 3D model, no parts overlap when each joint moves on its own through its range.

## What to print

| STL | Count | What it is | Material | Infill | How it prints |
|---|---|---|---|---|---|
| `palm_front` | 1 | Palm, front slice | PLA or PETG | solid | Flat cut face down, small supports, under the wrist lug |
| `palm_middle` | 1 | Palm, middle slice | PLA or PETG | solid | Flat cut face down, small supports |
| `palm_back` | 1 | Palm, back slice | PLA or PETG | solid | Flat cut face down, no supports |
| `front_slice` | 1 | Forearm, front slice | PLA or PETG | solid | Flat cut face down, small supports |
| `middle_slice` | 1 | Forearm, middle slice | PLA or PETG | solid | Flat cut face down, small supports |
| `back_slice` | 1 | Forearm, back slice | PLA or PETG | solid | Flat cut face down, small supports |
| `front_cover` | 1 | Cover over the finger spools | PLA or PETG | solid | Standing on a thin edge, tree supports, inside only, 8 mm brim |
| `wrist_cover` | 1 | Cover near the wrist | PLA or PETG | solid | Standing on a thin edge, tree supports, inside only, 8 mm brim |
| `bone_35` | 2 | Index and ring: long bone | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_22` | 2 | Index and ring: middle bone | PLA or PETG | solid | Flat closed side down, no supports |
| `tip_24` | 3 | Index, ring and middle: fingertip | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_38` | 1 | Middle finger: long bone | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_23` | 1 | Middle finger: middle bone | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_29` | 1 | Little finger: long bone | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_21` | 1 | Little finger: middle bone | PLA or PETG | solid | Flat closed side down, no supports |
| `tip_22` | 1 | Little finger: fingertip | PLA or PETG | solid | Flat closed side down, no supports |
| `bone_34` | 1 | Thumb: long bone | PLA or PETG | solid | Flat closed side down, no supports |
| `tip_26` | 1 | Thumb: fingertip | PLA or PETG | solid | Flat closed side down, no supports |
| `knuckle` | 4 | Plug joining each finger to the palm | PLA or PETG | 40 % gyroid | As on the plate, no supports |
| `spool` | 8 | Winds the lines, one per servo | PLA or PETG | solid | Flat, no supports |
| `thumb_base` | 1 | Thumb root | PLA or PETG | solid | As on the plate, tree supports, 5 mm brim |
| `wrist_ring` | 1 | Wrist joint | PLA or PETG | solid | As on the plate, tree supports, 5 mm brim |
| `base` | 1 | Bench base | PLA or PETG | 60 % gyroid | Flat, no supports |
| `spine_index` | 2 | Index and ring spine | TPU 95A | solid | On its side, no supports |
| `spine_middle` | 1 | Middle finger spine | TPU 95A | solid | On its side, no supports |
| `spine_little` | 1 | Little finger spine | TPU 95A | solid | On its side, no supports |
| `spine_thumb` | 1 | Thumb spine | TPU 95A | solid | On its side, no supports |
| `palm_pad` | 1 | Grip pad glued to the palm | TPU 95A | solid | Flat back down, no supports |

The pieces in `stl/model-only` are sections of the same spines, used only to animate the 3D model. Don't print them.

STL files are in millimetres and mostly not turned for printing. The [print plates](print-plates) already have the parts turned the right way.
