# Building the split version

This guide is for the **split version**: the palm and the forearm are three slices each, which print lying flat and bolt together. [The other version](../unibody/BUILD.md) has its own guide.

**Nothing here has been load-tested.** Read [the strength estimates](README.md#estimated-strength) and [the safety notes](../../README.md#safety) first, and see [the parts list](PARTS.md).

Any part printed below 100 % infill uses **gyroid**, never a grid or crisscross pattern.

## Print plates

| Plate | What is on it |
|---|---|
| [`hand-rigid-parts-without-palm.3mf`](print-plates/hand-rigid-parts-without-palm.3mf) | Bones, knuckle plugs, spools, thumb base and wrist ring |
| [`palm_front.3mf`](print-plates/palm_front.3mf) | Front palm slice |
| [`palm_middle.3mf`](print-plates/palm_middle.3mf) | Middle palm slice |
| [`palm_back.3mf`](print-plates/palm_back.3mf) | Back palm slice |
| [`front_slice.3mf`](print-plates/front_slice.3mf) | Front forearm slice |
| [`middle_slice.3mf`](print-plates/middle_slice.3mf) | Middle forearm slice |
| [`back_slice.3mf`](print-plates/back_slice.3mf) | Back forearm slice |
| [`front_cover.3mf`](print-plates/front_cover.3mf) | The front cover |
| [`wrist_cover.3mf`](print-plates/wrist_cover.3mf) | The wrist cover |
| [`base.3mf`](print-plates/base.3mf) | The bench base |
| [`tpu-spines.3mf`](print-plates/tpu-spines.3mf) | Five TPU spines |
| [`tpu-palm-pad.3mf`](print-plates/tpu-palm-pad.3mf) | The TPU palm pad |
| [`trial-index-finger-rigid.3mf`](print-plates/trial-index-finger-rigid.3mf) | The rigid parts of one trial finger |

The plates hold the turn, walls, infill, supports and brim for each part. Check them in your slicer before printing: only some of these plates have been printed.

## Which piece is which

Many of the pieces look alike, so sort them before you start.

![Which printed bone, tip and plug goes on which finger](print-plates/finger-pieces-labeled.png)

*The pieces are the same in both versions, but [`hand-rigid-parts-without-palm.3mf`](print-plates/hand-rigid-parts-without-palm.3mf) places them differently and has no palm. Go by the lengths, not the positions.*

![Which TPU spine goes in which finger](print-plates/spines-labeled.png)

*This matches [`tpu-spines.3mf`](print-plates/tpu-spines.3mf). The marked length tells the spines apart.*

## Tools

- Soldering iron
- 2.5 mm and 2 mm hex keys, ball end
- Small Phillips screwdriver
- Flush cutters
- Needle-nose pliers
- Hobby knife
- 0.4 to 0.5 mm steel wire, 0.6 m, to pull the lines through

## First: a trial finger

Print one index spine, its three bones and one knuckle plug first. The bones should slide onto the spine from the side by hand. The finger should sit straight against its back stops and snap open when you let go. Too tight or loose: tune the flow and print again before the rest. Then hold it fully closed for an hour, let go, wait 10 minutes and note how far short of straight it stops. If that is more than about 10 degrees, change the springs before you build the rest.

`print-plates/trial-index-finger-rigid.3mf` holds the rigid parts of this trial. Print `stl/spine_index.stl` in TPU for the spine.

## Printing and preparing parts

### Print the red TPU parts

Parts: `spine_index`, `spine_middle`, `spine_little`, `spine_thumb`, `palm_pad`

Dry the filament first: damp TPU prints weak and stringy. Feed it from an outside spool, not the AMS: TPU 95A jams there. The five spines lie on their side, solid, slow and with no supports. They come off bent back, which is right. Print the index spine twice: the ring finger is the same. The palm pad lies on its flat back. It needs no supports either.

### Print the white bones lying down

Parts: `bone_35`, `bone_38`, `bone_29`, `bone_34`, `bone_22`, `bone_23`, `bone_21`, `tip_22`, `tip_24`, `tip_26`

Flat closed side on the bed, slots facing up. No supports and no brim. The bed edges are beveled, not round, so the undersides should come out clean. Print them solid. PLA slowly gives way under a hard grip held for hours, so let the hand open when it isn't in use. A piece of PTFE tube should slide through each round hole.

### Print and clean the thumb base

Parts: `thumb_base`

Use tree supports and a brim. Pick the supports out of the socket with a knife. Push the steel wire through the wire holes. It must slide freely.

### Print the three forearm slices lying flat

Parts: `front_slice`, `middle_slice`, `back_slice`

Each lies on its flat cut face, and none is more than about 31 mm tall. They need only small supports. Print them solid. Push the steel wire through every wire hole before you go on.

### Melt 49 inserts into the slices

Parts: `front_slice`, `middle_slice`, `back_slice`

30 for the servos, 8 for the two covers, 4 underneath, and 7 in the flat back of the front slice for the joining screws. Iron at about 200 to 210 °C, since PLA softens early. Push slowly, stop flush and let each one cool.

### Print the two covers

Parts: `front_cover`, `wrist_cover`

Each stands on a thin edge, about 105 to 109 mm tall, so give it an 8 mm brim. Don't open up the web: it is meant to keep fingertips off the spools. If a strand breaks, glue it back.

### Print the three palm slices lying flat

Parts: `palm_front`, `palm_middle`, `palm_back`

Each lies on its flat cut face, and the tallest is about 21 mm. Only the wrist lug on the front slice should need a support. Print them solid. Clear the six tube holes until a piece of PTFE tube slides in. The two on the thumb side curve, so use the steel wire there. Clear the axle holes until an M4 screw turns freely.

### Melt five inserts into the front palm slice

Parts: `palm_front`, `palm_middle`, `palm_back`

They go in its flat back, for the joining screws. Iron at about 200 to 210 °C. Push slowly, stop flush and let each one cool.

### Melt four M4 inserts into the ring

Parts: `wrist_ring`

One in each end and one in the front and back. Iron at 200 to 210 °C. They carry the whole hand, so sink them straight and flush.

### Melt an insert into each plug

Parts: `knuckle`

Iron at 200 to 210 °C. One in the 4 mm hole in the back. The small hole above it is for a lock pin.

### Start the clamp screws

Parts: `spool`

Run an M3 × 6 button-head screw in and out of both threaded holes once, to clear them. Check that a line passes in at the rim and out through the middle.

## Assembly

### 1. Trim the red spine

Trim any strings, and poke the round holes clear. The animation shows this same piece straightened. It's one part, so don't cut it.

### 2. Slide the fingertip on

Work from the fingertip down. Push the spine's far end sideways into the slot, until it sits flush. The pad ends up outside, on the front.

### 3. Lock it with a short tube

Cut a 11 mm piece of PTFE tube. Push it up the round hole from below, through the red part, until it stops. It should be tight in the red part. That grip holds the bone on.

### 4. Add the middle bone

Slide it on the same way. It only fits with the pad at the front. Push in a 16.5 mm tube from below. It should sit inside the bone at both ends.

### 5. Add the long bone

The same, with a 26 mm tube. The finger should now stay straight and refuse to bend backwards.

### 6. Key it into the knuckle plug

Slide the square root of the spine into the plug from its open side. Cut a 9 mm pin from 1.75 mm filament. Push it into the small hole in the back, through the red root. Trim it flush and touch the end with superglue.

### 7. Build the other three fingers

Middle has the longest bones, little the shortest. Ring is the same as index. Tubes: 29 mm, 17.5 mm and 11 mm for the middle finger, 20 mm, 15.5 mm and 9.5 mm for the little.

### 8. Build the thumb

The same way, tip first, with a 12.5 mm and then a 27 mm tube. Then slide the root of the spine into the thumb base from its open side, and pin it like the fingers.

### 9. Bolt the three palm slices together

Lay the front slice pad side down. Set the middle slice on it, then the back slice. Run five M3 × 25 screws in from the back. Start them all, then tighten evenly until they are snug.

### 10. Put the thumb on its axle

Drop the M4 nut into its slot at the front of the heel. Slide the thumb's barrel in from the front, its tooth to the back. Run the M4 × 35 screw through from the outer side into the nut. Tighten, back off a quarter turn, and lock the nut with a drop of superglue. It should swing a full 100 degrees by its own weight.

### 11. Stick the palm pad on

Try it dry first: flat back on the flat seat, creases toward you, wavy edge toward the fingers. Sand both faces lightly. Wipe them with isopropyl alcohol and let them dry. Spread a thin, even layer of flexible superglue right to the pad's edge. Press it down, hold for a minute, and leave it 24 hours before the hand grips anything. Use the flexible, rubber-toughened kind: ordinary superglue can crack where the soft pad bends. A flexible contact glue works too.

### 12. Fit the thumb's return cord

Use a 150 mm piece of the red TPU filament. Melt a 4 mm ball onto one end with the soldering iron. Thread the other end into the thumb's upper groove, round it, and up through the hole to the back of the palm. Mark it 51 mm from the ball. Pull the mark out, cut 4 mm past it, melt a second ball, and let it snap back into its pocket. The thumb should spring open by itself. If it's lazy, make a cord 2 mm shorter.

### 13. Drop the fingers into the palm

Pads face the front. Fix each with one M3 × 10 screw from the back of the palm.

### 14. Bolt the three slices together

Lay the front slice face down. Set the middle slice on it, then the back slice. Run six M3 × 30 screws in from the back: four low, one on the left halfway up, and one at the top left. Start them all, then tighten evenly until they are snug. Leave out the seventh, at the top right: the wrist servos slide in past it.

### 15. Hold the ring in the front slice

Press a bronze bushing into each of the two lugs on top, from the inside, until it's flush. Put the ring between them, slot running left to right. Run one M4 × 12 countersunk screw through each lug into the ring. Tighten until the head touches, then back off a quarter turn. The ring must swing freely. Lock the thread only with a drop of superglue.

### 16. Put the six tubes in the palm

Fingers: push a PTFE tube up each hole at the wrist until it stops at the plug. Thumb: the same with the two on the thumb side, as far as the bend. Cut each so that 35 mm hangs out below the palm.

### 17. Hang the palm on the wrist

Pass the six tubes through the ring's slot, all in one row, and into the six holes on top of the forearm. They stop 7 mm down. The palm's lugs go in front of and behind the ring. Fix them with the other two M4 × 12 screws, the same way. Nod and tilt it by hand. Trim any tube that pushes back.

### 18. Fit the six finger servos

They slide in from the front, side by side, in two rows of three. Feed each plug through first. The outer four go in with their shafts at the lower end, the middle two with theirs at the upper end. Four M3 × 8 screws and washers each. Leads go out through the back and sides, away from the spools.

### 19. Fit the two wrist servos

They slide in from the right, one above the other, with both shafts at the lower end. Lower one first. Its two bottom holes take M3 × 8 screws and washers. The upper one's lower ears lie on top of the lower one's upper ears. Hold both with the two M3 × 10 screws, then add M3 × 8 at the top. Last, run the seventh M3 × 30 screw in from the back, at the top right.

### 20. Plug the servos into the board

From the front, left to right. Lower row: 0 ring, 4 index, 2 thumb swing. Upper row: 3 little, 1 middle, 5 thumb bend. At the wrist: 6 on top nods it, 7 below tilts it. Power goes to the board's own screw terminal, never through the ESP32 or Arduino. Join their grounds.

### 21. Park the servos

Fingers: seen from the front, ring, little and middle close counterclockwise. Index and both thumb servos close clockwise. Send each to the end that leaves a full half turn in its closing direction. Wrist: send both to the middle of their travel. Then switch the power off.

### 22. Fit the spools

All eight are the same. Screw a round horn to the flat back of each with four M2 screws. Push each onto its shaft without turning it, then fit the horn's center screw through the middle.

### 23. Pull the six finger lines through

Cut six 700 mm lines. Tie a metal bead to one end of each and seal the knot with superglue. Push the steel wire up from the forearm, through the tubes, to the pocket in the open side of the fingertip. Hook the line on and pull it down until the bead seats. The thumb-swing line starts at the pocket beside the thumb's lower groove. Lay it in that groove, then down the hole behind it.

### 24. Wind and clamp the finger lines

Each line drops onto the edge of its own spool: the left edge for ring, little and middle, the right edge for index and both thumb lines. The lower row's lines pass in front of the upper row's spools, and none should touch the wrist servos. Lay one full turn in the groove, in the closing direction. Feed the end in at the rim and out through the middle. Pull until the slack is gone but the finger is still straight. Tighten an M3 × 6 screw onto it and trim to 3 mm.

### 25. String the wrist

Cut four 700 mm lines with a bead each. Drop them through the four cups under the palm: front, back, left and right. Each goes down the horn below it. Front, back and left run through a vein and come out on the right side. The right one drops straight down. Servo 6, the upper one, takes front and back. Servo 7 takes left and right.

### 26. Clamp the wrist lines

Hold the hand straight. Wrap each line three quarters of a turn around its spool, the pair in opposite directions. Pull both snug and clamp one under each M3 × 6 screw. The wrist should feel firm in the middle, with a little play at the ends of its travel.

### 27. Screw on the covers and base

The wide cover goes over the finger spools. The curved one wraps the wrist's front and right side: slide it on from the right. Four M3 × 8 screws each. The base takes four M3 × 12 screws from below. Check that no lead or line is trapped, and that every spool still turns.

### 28. Fix it down and set the travel

Screw or clamp all four feet to a bench. It can tip over when it's loose. Never run it with a cover off. Keep fingers, hair and sleeves clear of the covers, the wrist and the hand while it's powered. PLA softens near 55 °C and a stalled servo gets hotter than that. Ease off within a few seconds of a full grip, and stop if a servo is too hot to touch. Move one servo at a time, 5 degrees a step, and save the angle where that joint stops. Expect about 165 degrees for a finger, 100 for thumb swing, 95 for thumb bend, 85 each way to nod and 60 each way to tilt. Swinging the thumb slackens its bend line, so add a third of the swing angle to the bend servo. Never send one further: a stalled servo overheats and can snap a line. When you stop, open the hand and leave the lines slack. Fingers left closed for hours bend the red springs for good.
