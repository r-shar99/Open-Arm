# SPDX-License-Identifier: Apache-2.0
"""Packs the printable STL files into the small model that the simulator loads.

  pip install numpy fast-simplification
  python software/sim/build_model.py

Run it again when the hand's shape changes. Sizes and joints come from
hardware/split/source, so check them here too if those change.
"""
import json
from pathlib import Path

import numpy as np
from fast_simplification import simplify

HERE = Path(__file__).resolve().parent
STL = HERE.parent.parent / "hardware" / "split" / "stl"
WHITE, RED = 0, 1
BONE = (0, -2.6, -1.5)                    # puts a bone's joint at its origin


def load(name):
    path = STL / (name + ".stl")
    raw = (path if path.exists() else STL / "model-only" / path.name).read_bytes()
    kind = np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
    count = int.from_bytes(raw[80:84], "little")
    v = np.frombuffer(raw, kind, count, 84)["v"].reshape(-1, 3)
    points, index = np.unique(v.round(4), axis=0, return_inverse=True)
    return points, index.reshape(-1, 3)


def knuckle():
    """The plug's file lies on its side, so stand it up with its lip at the back."""
    p, f = load("knuckle")
    mid = (p[:, 0].max() + p[:, 0].min()) / 2
    for end in (1, -1):
        tip = p[end * (p[:, 0] - mid) > 13]
        if np.ptp(tip[:, 1]) < 8:              # only the lip reaches this far
            back = np.sign(tip[:, 1].mean())
            z = end * (p[:, 0] - mid) + 3.1 - 13.6
            y = back * p[:, 1]
            x = p[:, 2] - 8
            q = np.stack([x, y, z], 1)
            return q, (f if end * back * 1 > 0 else f[:, ::-1])
    raise SystemExit("knuckle.stl has changed shape: update knuckle()")


# The bench base is left out, since here the arm floats over your own.
# Each moving link: the files in it, where each sits, its colour and how many triangles to keep.
LINKS = {
    "forearm": [("back_slice", (0, 0, 0), WHITE, 5000),
                ("middle_slice", (0, 0, 0), WHITE, 3500), ("front_slice", (0, 0, 0), WHITE, 5000),
                ("front_cover", (0, 0, 0), WHITE, 5000), ("wrist_cover", (0, 0, 0), WHITE, 6000)],
    "ring": [("wrist_ring", (0, 0, 0), WHITE, 1200)],
    "palm": [("palm_front", (0, 0, 0), WHITE, 4500), ("palm_middle", (0, 0, 0), WHITE, 7000),
             ("palm_back", (0, 0, 0), WHITE, 3000), ("palm_pad", None, RED, 2500)]
            + [("knuckle", at, WHITE, 500) for at in ((30, 0, 86), (10, 0, 90), (-10, 0, 86), (-30, 0, 76))],
    "thumb0": [("thumb_base", (0, 0, 0), WHITE, 4000)],
    "thumb1": [("bone_34", BONE, WHITE, 1000), ("spine_34", (0, 0, 0), RED, 700)],
    "thumb2": [("tip_26", BONE, WHITE, 1200), ("spine_tip_26", (0, 0, 0), RED, 800)],
}
for finger, a, b, c in (("index", 35, 22, 24), ("middle", 38, 23, 24), ("little", 29, 21, 22)):
    LINKS[finger + "1"] = [("bone_%d" % a, BONE, WHITE, 1000), ("spine_%d" % a, (0, 0, 0), RED, 700)]
    LINKS[finger + "2"] = [("bone_%d" % b, BONE, WHITE, 900), ("spine_%d" % b, (0, 0, 0), RED, 500)]
    LINKS[finger + "3"] = [("tip_%d" % c, BONE, WHITE, 1200), ("spine_tip_%d" % c, (0, 0, 0), RED, 700)]


def main():
    blob, table = b"", {}
    total = 0
    for link, parts in LINKS.items():
        table[link] = []
        for name, at, colour, keep in parts:
            p, f = knuckle() if name == "knuckle" else load(name)
            if name == "palm_pad":                # its frame faces out of the palm
                p = np.stack([p[:, 0], -p[:, 2] - 13, p[:, 1] + 56], 1)
            else:
                p = p + np.array(at)
            if len(f) > keep:
                p, f = simplify(p.astype("f4"), f.astype("i4"), target_count=keep, agg=9)
            total += len(f)
            p = (np.asarray(p) * 50).round().astype("<i2")       # 0.02 mm steps
            f = np.asarray(f).astype("<u2")
            assert len(p) < 65536
            table[link].append({"colour": colour, "points": [len(blob), len(p)],
                                "faces": [len(blob) + p.nbytes, len(f)]})
            blob += p.tobytes() + f.tobytes()
            blob += b"\0" * (-len(blob) % 4)
    (HERE / "model.bin").write_bytes(blob)
    (HERE / "model.json").write_text(json.dumps(table, separators=(",", ":")) + "\n")
    print("%d triangles, %d KB" % (total, len(blob) // 1024))


if __name__ == "__main__":
    main()
