partdown 3
assembly "Finger" {
  use plug = part("knuckle.part")
  // The one-piece spine, drawn in stretches so that it can bend at the joints.
  use root = part("spine_root.part")
  use spring_a = part("spine_spring.part", t: 2.18 mm, free: 8.5 mm)
  use spine_a = part("spine_29.part")
  use spring_b = part("spine_spring.part", t: 2.3 mm)
  use spine_b = part("spine_21.part")
  use spring_c = part("spine_spring.part", t: 2.59 mm)
  use spine_c = part("spine_tip_22.part")
  use proximal = part("bone_29.part")
  use middle = part("bone_21.part")
  use tip = part("tip_22.part")
  use tube_a = part("tube.part", length: 20 mm)
  use tube_b = part("tube.part", length: 15.5 mm)
  use tube_c = part("tube.part", length: 9.5 mm)

  joint root_in = fixed(plug.high_pivot, root.low_pivot, same_way: true)
  // One wire closes all three joints. Each spring bends half at either end, so the first two joints fold 80 degrees and the last 56.
  joint curl = revolute(plug.high_pivot, spring_a.low_pivot, same_way: true, limit: 0..40 deg, at: 0 deg)
  joint knuckle_b = revolute(spring_a.high_pivot, spine_a.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint mid_a = revolute(spine_a.high_pivot, spring_b.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint mid_b = revolute(spring_b.high_pivot, spine_b.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint end_a = revolute(spine_b.high_pivot, spring_c.low_pivot, same_way: true, follows: curl, ratio: 0.7)
  joint end_b = revolute(spring_c.high_pivot, spine_c.low_pivot, same_way: true, follows: curl, ratio: 0.7)
  joint proximal_on = fixed(spine_a.low_pivot, proximal.low_pivot, same_way: true)
  joint middle_on = fixed(spine_b.low_pivot, middle.low_pivot, same_way: true)
  joint tip_on = fixed(spine_c.low_pivot, tip.low_pivot, same_way: true)
  joint tube_a_in = fixed(proximal.tube_seat, tube_a.seat, same_way: true)
  joint tube_b_in = fixed(middle.tube_seat, tube_b.seat, same_way: true)
  joint tube_c_in = fixed(tip.tube_seat, tube_c.seat, same_way: true)
}
