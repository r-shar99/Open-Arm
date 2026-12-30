partdown 3
assembly "Forearm split options" {
  use option_c = assembly("three_slices.asm")
  // The three options stand side by side. They are not one machine.
  frame spot_b = place(origin: [125 mm, 0, 0], z: [0, 0, 1], x: [1, 0, 0])
  frame spot_c = place(origin: [250 mm, 0, 0], z: [0, 0, 1], x: [1, 0, 0])
  joint c_here = fixed(spot_c, option_c.middle_slice.origin_mark, same_way: true)
}
