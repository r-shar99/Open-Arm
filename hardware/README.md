# Hardware files

| Folder | Contents |
|---|---|
| [`unibody`](unibody) | The full arm with a one-piece palm and a one-piece forearm |
| [`split`](split) | The full arm with a three-slice palm and a three-slice forearm |
| [`finger-trial`](finger-trial) | A single finger on a bench block, for testing the spring |
| [`manifest.json`](manifest.json) | Both versions as data: every printed part and fastener, with counts and print settings |

Each version is complete, so you only need one of the two folders. The [main README](../README.md#choose-a-version) compares them.

## Same in both, different in each

- **Same files:** fingers, thumb, spines, knuckle plugs, thumb base, wrist ring, spools, palm pad and base.
- **Unibody only:** `palm`, `forearm`, `front_guard` and `wrist_guard`.
- **Split only:** `palm_front`, `palm_middle`, `palm_back`, `front_slice`, `middle_slice`, `back_slice`, `front_cover` and `wrist_cover`.

The palms and forearms share the same mounting points for the fingers, wrist, servos and base. Mixing a palm from one version with a forearm from the other should work, but the covers only fit their own forearm. The renders of the [hand poses](../docs/images/hand-poses.jpg) use such a mix.

## Formats

- `source/*.part` and `source/*.asm` are text descriptions of parts and assemblies, in the "partdown" format of the Claude 3D Builds tool they were designed in. `main.asm` is the whole arm. Shapes that were sculpted or optimised are imported from the STL files, so their sizes can't be edited in the text.
- `source/*.test` are the load cases used in the strength simulations: where each part is held, and what pulls on it.
- `source/*.tab` hold the interactive build guide and motion demo, as JSON.
- `stl/*.stl` are binary STL files in millimetres. Each is in its own part's coordinates, and most aren't turned for printing.
- `print-plates/*.3mf` are turned for printing and carry the print settings, for Bambu Studio and similar slicers.

## Finger trial

This one is fully parametric: its shapes are all in the `.part` files. The bench block isn't on a print plate yet.
