// @ts-nocheck  // hide microbit-specific API errors when developing in VS Code
// tests go here; this will not be compiled when this package is used as a library

basic.forever(() => {
    basic.showNumber(as5600.angle());
})

as5600.onRotated(as5600.RotationDirection.Clockwise, () => {
    basic.showArrow(ArrowNames.East)
})
as5600.onRotated(as5600.RotationDirection.CounterClockwise, () => {
    basic.showArrow(ArrowNames.West)
})

input.onButtonPressed(Button.A, () => {
    as5600.setZeroPosition();
    basic.showIcon(IconNames.Yes);
})

input.onButtonPressed(Button.B, () => {
    if (!as5600.magnetDetected()) {
        basic.showIcon(IconNames.No);
    } else if (as5600.magnetStatus() != as5600.MagnetStatus.Ok) {
        basic.showIcon(IconNames.Confused);
    } else {
        basic.showIcon(IconNames.Happy);
    }
})
