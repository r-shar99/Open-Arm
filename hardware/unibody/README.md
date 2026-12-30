# Unibody version

The palm is one piece and the forearm is one piece. Everything needed to build this version is in this folder.

- [Build guide](BUILD.md)
- [Parts list](PARTS.md)
- [`print-plates`](print-plates): 3MF files, turned and set up for printing, with labelled guides to [the finger pieces](print-plates/finger-pieces-labeled.png) and [the spines](print-plates/spines-labeled.png)
- [`stl`](stl): the meshes on their own
- [`source`](source): the editable design files

Not sure which version you want? [Compare them](../../README.md#choose-a-version).

## Good to know before you print

- The forearm stands 242 mm tall, close to the limit of a 256 mm printer. The palm stands 104 mm tall.
- Both need heavy tree supports and a brim. The palm alone has about 1,300 mm² that needs support.
- The layers run across the arm, so a badly bonded print loses more strength here than in the split version. Dry the filament first.
- If the forearm fails near the end, you lose the whole piece.

## Estimated strength

These are computer estimates for solid, well-bonded PLA under short loads. **Nothing has been load-tested.**

| Check | Estimate |
|---|---|
| Palm at a full grip, 110 N on each finger's line | About 2.0×, against a target of 2, so there's no spare margin. About 0.92× if the layers bond badly, which means it could break. The weakest spot is by the middle finger's socket. |
| Forearm with all six finger servos stalled | About 2.3×, from an earlier run |
| Forearm buckling, same load | About 16× |
| Forearm movement, same load | About 0.8 mm |

"2×" means the part is estimated to be twice as strong as that load needs. Start with light grips.

## What to print

| STL | Count | What it is | Material | Infill | How it prints |
|---|---|---|---|---|---|
| `palm` | 1 | Palm | PLA or PETG | solid | Standing up, tree supports, 8 mm brim |
| `forearm` | 1 | Forearm | PLA or PETG | solid | Standing up, tree supports, 8 mm brim |
| `front_guard` | 1 | Cover over the finger spools | PLA or PETG | solid | Standing up, tree supports, inside only, 8 mm brim |
| `wrist_guard` | 1 | Cover near the wrist | PLA or PETG | solid | Standing up, tree supports, inside only, 8 mm brim |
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
