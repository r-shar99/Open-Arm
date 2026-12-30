# Hardware files

## Formats

- `source/*.part` and `source/*.asm` are text descriptions of parts and assemblies, in the "partdown" format of the Claude 3D Builds tool they were designed in. Shapes that were sculpted or optimised are imported from the STL files in `stl/`, so their sizes can't be edited in the text.
- `source/*.test` are the load cases used in the strength simulations: where each part is held, and what pulls on it.
- `source/*.tab` hold the interactive build guide and motion demo.
- `stl/*.stl` are binary STL files in millimetres. Most are in their assembled position, so rotate them before you print. The [print plates](../print-plates) already have parts turned the right way.

## Hand: what to print

| STL | Count | Material | How it prints |
|---|---|---|---|
| `bone_35`, `bone_22`, `tip_24` | 2 each | PLA or PETG | Index and ring fingers. Flat closed side down, no supports |
| `bone_38`, `bone_23`, `tip_24` | 1 each | PLA or PETG | Middle finger |
| `bone_29`, `bone_21`, `tip_22` | 1 each | PLA or PETG | Little finger |
| `bone_34`, `tip_26` | 1 each | PLA or PETG | Thumb |
| `knuckle` | 4 | PLA or PETG | 40 % gyroid infill |
| `thumb_base`, `wrist_ring`, `palm` | 1 each | PLA or PETG | Tree supports and a brim |
| `spool` | 8 | PLA or PETG | No supports |
| `forearm` | 1 | PLA or PETG | The older one-piece forearm, standing up with tree supports |
| `front_guard`, `wrist_guard` | 1 each | PLA or PETG | Covers for the one-piece forearm |
| `base` | 1 | PLA or PETG | 60 % gyroid infill, no supports |
| `spine_index` | 2 | TPU 95A | Index and ring. On its side, solid, no supports |
| `spine_middle`, `spine_little`, `spine_thumb` | 1 each | TPU 95A | The same |
| `palm_pad` | 1 | TPU 95A | Flat back down |

The other `spine_*` files (`spine_21` to `spine_38`, `spine_root` and `spine_tip_*`) are sections of the same spines, used only to animate the model. Don't print them.

## Three-slice forearm

**Not ready to print:** the joining screws haven't been strength-checked.

`front_slice` and `middle_slice` print lying on their flat backs, and `back_slice` on its flat front. The tallest is 31 mm. `front_cover` and `wrist_cover` print standing on a thin edge, so use an 8 mm brim. Their openings are kept small to keep fingertips off the turning spools, so don't enlarge them.

## Finger trial

This one is fully parametric: its shapes are all in the `.part` files. Its meshes are in `print-plates/finger-trial-rigid.3mf` and `print-plates/finger-trial-tpu-spine.3mf`. The bench block isn't on a plate yet.
