# AS5600 Magnetic Angle Sensor — MakeCode Extension

MakeCode extension for the AS5600 magnetic rotary angle sensor. Reads absolute rotation angle
over I2C — no mechanical detents, no switch, contactless, and doesn't wear out like a
potentiometer.

- Angle in degrees (0-360) and raw 12-bit reading
- Software zero-position calibration (no permanent chip writes)
- Magnet detected / magnet status blocks to help diagnose placement issues
- AGC value for fine-tuning magnet distance
- Rotation events (clockwise / counterclockwise) and angle-change-since-last-call

## Hardware Setup

The AS5600 communicates over I2C, which is fixed to specific pins on the micro:bit — there's
no pin choice like with digital sensors.

| AS5600 pin | micro:bit pin | Notes            |
| ---------- | -------------- | ----------------- |
| VCC        | 3V             |                    |
| GND        | GND            |                    |
| SCL        | P19            | Fixed I2C clock    |
| SDA        | P20            | Fixed I2C data     |

P19/P20 don't overlap with the LED matrix pins (P3, P4, P6, P7, P10) or the
accessibility-reserved pin (P12), so no conflicts to worry about.

Mount the diametrically-magnetized magnet centered above (or below) the chip, 0.5-3mm away
per the datasheet. Use `AS5600 magnet status` to check placement — "too weak" usually means
too far away or off-center, "too strong" means too close.

## Blocks

### Angle

```sig
as5600.angle()
as5600.rawAngle()
as5600.setZeroPosition()
as5600.angleChange()
```

### Magnet

```sig
as5600.magnetDetected()
as5600.magnetStatus()
as5600.agcValue()
```

### Rotation events

```sig
as5600.onRotated(as5600.RotationDirection.Clockwise, () => {})
as5600.onRotated(as5600.RotationDirection.CounterClockwise, () => {})
```

## Example: show angle, calibrate zero with button A

```blocks
basic.forever(() => {
    basic.showNumber(as5600.angle())
})

input.onButtonPressed(Button.A, () => {
    as5600.setZeroPosition()
    basic.showIcon(IconNames.Yes)
})
```

## Example: react to rotation direction

```blocks
as5600.onRotated(as5600.RotationDirection.Clockwise, () => {
    basic.showArrow(ArrowNames.East)
})
as5600.onRotated(as5600.RotationDirection.CounterClockwise, () => {
    basic.showArrow(ArrowNames.West)
})
```

## Acknowledgements

Register map and behavior based on the AMS AS5600 datasheet.

## Supported targets

- for PXT/microbit
