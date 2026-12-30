partdown 3
assembly "Thumb" {
  use base = part("thumb_base.part")
  // The one-piece spine, drawn in stretches so that it can bend at the joints.
  use root = part("spine_root.part")
  use spring_a = part("spine_spring.part", t: 2.18 mm, free: 8.5 mm)
  use spine_a = part("spine_34.part")
  use spring_b = part("spine_spring.part", t: 2.74 mm)
  use spine_b = part("spine_tip_26.part")
  use segment = part("bone_34.part")
  use tip = part("tip_26.part")
  use tube_a = part("tube.part", length: 27 mm)
  use tube_b = part("tube.part", length: 12.5 mm)

  joint root_in = fixed(base.high_pivot, root.low_pivot, same_way: true)
  // One wire bends both upper joints. The lower spring is softer, so that joint folds 1.7 times as far, as a thumb does when it pinches.
  joint bend = revolute(base.high_pivot, spring_a.low_pivot, same_way: true, limit: 0..40 deg, at: 0 deg)
  joint near_b = revolute(spring_a.high_pivot, spine_a.low_pivot, same_way: true, follows: bend, ratio: 1)
  joint end_a = revolute(spine_a.high_pivot, spring_b.low_pivot, same_way: true, follows: bend, ratio: 0.59)
  joint end_b = revolute(spring_b.high_pivot, spine_b.low_pivot, same_way: true, follows: bend, ratio: 0.59)
  joint segment_on = fixed(spine_a.low_pivot, segment.low_pivot, same_way: true)
  joint tip_on = fixed(spine_b.low_pivot, tip.low_pivot, same_way: true)
  joint tube_a_in = fixed(segment.tube_seat, tube_a.seat, same_way: true)
  joint tube_b_in = fixed(tip.tube_seat, tube_b.seat, same_way: true)
}
