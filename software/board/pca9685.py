# SPDX-License-Identifier: Apache-2.0
"""PCA9685 servo board driver."""
import time


class PCA9685:
    def __init__(self, i2c, address=0x40, low_us=500, high_us=2500, oe=None):
        self.i2c, self.address = i2c, address
        self.low, self.high = low_us, high_us
        self.oe = oe                              # optional output-enable pin
        # The board keeps driving through an ESP32 reset, so silence it first.
        if oe:
            oe.value(1)
        self._reg(0xFD, b"\x10")                  # every output fully off
        self._reg(0x00, b"\x10")                  # sleep, needed to set the rate
        self._reg(0xFE, bytes([121]))             # 25 MHz / 4096 / 50 Hz - 1
        self._reg(0x00, b"\x20")                  # wake, auto-increment
        time.sleep(0.005)
        if oe:
            oe.value(0)

    def _reg(self, reg, data):
        self.i2c.writeto_mem(self.address, reg, data)

    def write(self, channel, degrees):
        reg = 0x06 + 4 * channel
        if degrees is None:
            self._reg(reg, b"\x00\x00\x00\x10")
            return
        us = self.low + (self.high - self.low) * degrees / 180
        n = int(us * 4096 / 20000 + 0.5)
        self._reg(reg, bytes([0, 0, n & 255, n >> 8]))
