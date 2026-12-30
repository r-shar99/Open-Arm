partdown 3
assembly "One-piece spring finger" {
  param strip = 2.3 mm in 1.6..2.4 mm "Spring thickness (return force)"
  param back = 25 deg in 5..30 deg "Printed bend-back at each joint"

  use block = part("block.part")
  use root = part("spine_root.part")
  use spring_1 = part("spine_spring.part", t: strip)
  use spine_1 = part("spine_a.part")
  use spring_2 = part("spine_spring.part", t: strip)
  use spine_2 = part("spine_b.part")
  use spring_3 = part("spine_spring.part", t: 1.126 * strip)
  use spine_3 = part("spine_c.part")
  use bone_1 = part("bone_1.part")
  use bone_2 = part("bone_2.part")
  use tip = part("tip.part")
  use tube_0 = part("tube_block.part")
  use tube_1 = part("tube.part", length: 26 mm)
  use tube_2 = part("tube.part", length: 13 mm)
  use tube_3 = part("tube.part", length: 11 mm)
  // The spine as it comes off the printer, lying beside the finger. It is curved back at every joint.
  use spine = part("spine.part", t: strip, back: back)

  joint root_in = fixed(block.seat, root.seat, same_way: true)
  // One wire closes all three joints. A joint's spring bends half at either end, so the first two fold 80 degrees and the last 56.
  joint curl = revolute(root.high_pivot, spring_1.low_pivot, same_way: true, limit: 0..40 deg, at: 0 deg)
  joint curl_1b = revolute(spring_1.high_pivot, spine_1.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint curl_2a = revolute(spine_1.high_pivot, spring_2.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint curl_2b = revolute(spring_2.high_pivot, spine_2.low_pivot, same_way: true, follows: curl, ratio: 1)
  joint curl_3a = revolute(spine_2.high_pivot, spring_3.low_pivot, same_way: true, follows: curl, ratio: 0.7)
  joint curl_3b = revolute(spring_3.high_pivot, spine_3.low_pivot, same_way: true, follows: curl, ratio: 0.7)
  joint bone_1_on = fixed(spine_1.seat, bone_1.seat, same_way: true)
  joint bone_2_on = fixed(spine_2.seat, bone_2.seat, same_way: true)
  joint tip_on = fixed(spine_3.seat, tip.seat, same_way: true)
  joint tube_0_in = fixed(block.tube_seat, tube_0.seat, same_way: true)
  joint tube_1_in = fixed(bone_1.tube_seat, tube_1.seat, same_way: true)
  joint tube_2_in = fixed(bone_2.tube_seat, tube_2.seat, same_way: true)
  joint tube_3_in = fixed(tip.tube_seat, tube_3.seat, same_way: true)
  frame bench_spot = place(origin: [52 mm, 46 mm, 0], z: [0, 0, 1], x: [1, 0, 0])
  joint spine_laid = fixed(bench_spot, spine.print_bed)

  pose straight = [curl: 0 deg]
  pose half_closed = [curl: 20 deg]
  pose closed = [curl: 40 deg]
}
