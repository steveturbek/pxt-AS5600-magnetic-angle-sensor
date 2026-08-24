// @ts-nocheck  // hide microbit specific code errors when developing in VS Code

/**
 * Blocks for the AS5600 magnetic rotary angle sensor (I2C).
 */
//% color="#2c8ec2" weight=80
//% icon=""
//% block="AS5600"
namespace as5600 {

  // Fixed 7-bit I2C address of the AS5600 (stock chip — AS5600L supports a
  // configurable address, but is out of scope for this extension).
  const I2C_ADDRESS = 0x36;

  // Registers used by this extension. See the AS5600 datasheet for the full map.
  const REG_STATUS = 0x0b; // bit5=MD (magnet detected) bit4=ML (too weak) bit3=MH (too strong)
  const REG_RAW_ANGLE = 0x0c; // 12-bit, unscaled angle (2 bytes, big-endian)
  const REG_AGC = 0x1a; // automatic gain control, 0-255 — rises as the magnet gets weaker/farther

  const STATUS_MD = 0x20;
  const STATUS_ML = 0x10;
  const STATUS_MH = 0x08;

  // Angle change (in raw 12-bit counts) needed to fire a rotation event.
  // Filters out sensor noise/jitter while the magnet is stationary.
  const ROTATION_EVENT_THRESHOLD = 20; // ~1.8 degrees

  // Unique control.raiseEvent IDs for this extension's background rotation events.
  const ROTATED_CLOCKWISE_ID = 5700;
  const ROTATED_COUNTERCLOCKWISE_ID = 5701;

  // Software zero offset, in raw 12-bit counts. Never written to the chip's
  // OTP burn registers — those allow only a handful of permanent writes, so
  // this extension keeps calibration entirely in RAM.
  let zeroOffset = 0;

  // Background rotation-event polling is only started once, the first time
  // onRotated() is used, so reading angle()/rawAngle() alone stays I2C-quiet.
  let pollingStarted = false;
  let lastPolledAngle = -1;

  // Tracks the previous reading for angleChange(), independent of the
  // event-polling background loop above.
  let lastChangeAngle = -1;

  export enum MagnetStatus {
    //% block="too weak"
    TooWeak = 0,
    //% block="ok"
    Ok = 1,
    //% block="too strong"
    TooStrong = 2,
  }

  export enum RotationDirection {
    //% block="clockwise"
    Clockwise = 0,
    //% block="counterclockwise"
    CounterClockwise = 1,
  }

  function readRegister8(reg: number): number {
    pins.i2cWriteNumber(I2C_ADDRESS, reg, NumberFormat.UInt8BE, false);
    return pins.i2cReadNumber(I2C_ADDRESS, NumberFormat.UInt8BE, false);
  }

  function readRegister16(reg: number): number {
    pins.i2cWriteNumber(I2C_ADDRESS, reg, NumberFormat.UInt8BE, false);
    const value = pins.i2cReadNumber(I2C_ADDRESS, NumberFormat.UInt16BE, false);
    return value & 0x0fff;
  }

  function readRawAngleRegister(): number {
    return readRegister16(REG_RAW_ANGLE);
  }

  // Shortest signed delta between two raw 12-bit angles, handling the 4095->0 wraparound.
  function shortestDelta(current: number, previous: number): number {
    let delta = current - previous;
    if (delta > 2048) delta -= 4096;
    if (delta < -2048) delta += 4096;
    return delta;
  }

  function startPolling(): void {
    if (pollingStarted) return;
    pollingStarted = true;
    control.inBackground(() => {
      while (true) {
        const current = readRawAngleRegister();
        if (lastPolledAngle != -1) {
          const delta = shortestDelta(current, lastPolledAngle);
          if (delta >= ROTATION_EVENT_THRESHOLD) {
            control.raiseEvent(ROTATED_CLOCKWISE_ID, 0);
          } else if (delta <= -ROTATION_EVENT_THRESHOLD) {
            control.raiseEvent(ROTATED_COUNTERCLOCKWISE_ID, 0);
          }
        }
        lastPolledAngle = current;
        basic.pause(20);
      }
    });
  }

  /**
   * The current angle, in degrees (0-360). Zero is the sensor's power-on
   * position unless setZeroPosition() has been called.
   */
  //% blockId=as5600_angle
  //% block="AS5600 angle (degrees)"
  //% weight=100
  //% group="Angle"
  //% tooltip="Read the current angle in degrees, adjusted by setZeroPosition() if used"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function angle(): number {
    const raw = readRawAngleRegister();
    const adjusted = ((raw - zeroOffset) + 4096) % 4096;
    return Math.round((adjusted * 360 / 4096) * 10) / 10;
  }

  /**
   * The current angle as an unscaled 12-bit reading (0-4095), ignoring
   * setZeroPosition(). Mainly useful for debugging.
   */
  //% blockId=as5600_rawangle
  //% block="AS5600 raw angle"
  //% weight=90
  //% group="Angle"
  //% tooltip="Read the unscaled 12-bit angle register (0-4095)"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function rawAngle(): number {
    return readRawAngleRegister();
  }

  /**
   * Set the current position as the new zero point for angle(). Stored in
   * RAM only — this does not use the chip's limited permanent burn writes.
   */
  //% blockId=as5600_setzeroposition
  //% block="AS5600 set current position as zero"
  //% weight=60
  //% group="Angle"
  //% tooltip="Use the current angle as the new zero point for angle() readings"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function setZeroPosition(): void {
    zeroOffset = readRawAngleRegister();
  }

  /**
   * The change in angle, in degrees, since the last time this block was
   * called. Positive is clockwise, negative is counterclockwise.
   */
  //% blockId=as5600_anglechange
  //% block="AS5600 angle change since last call"
  //% weight=50
  //% group="Angle"
  //% tooltip="Degrees moved since the last call to this block (positive = clockwise)"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function angleChange(): number {
    const current = readRawAngleRegister();
    if (lastChangeAngle == -1) {
      lastChangeAngle = current;
      return 0;
    }
    const delta = shortestDelta(current, lastChangeAngle);
    lastChangeAngle = current;
    return Math.round((delta * 360 / 4096) * 10) / 10;
  }

  /**
   * Whether the sensor currently detects a magnet in range.
   */
  //% blockId=as5600_magnetdetected
  //% block="AS5600 magnet detected"
  //% weight=80
  //% group="Magnet"
  //% tooltip="True if a magnet is currently detected in range"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function magnetDetected(): boolean {
    return (readRegister8(REG_STATUS) & STATUS_MD) != 0;
  }

  /**
   * Magnet field strength status — use this to troubleshoot magnet
   * placement (too far, too close, or off-axis).
   */
  //% blockId=as5600_magnetstatus
  //% block="AS5600 magnet status"
  //% weight=75
  //% group="Magnet"
  //% tooltip="Whether the magnet field is too weak, ok, or too strong"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function magnetStatus(): MagnetStatus {
    const status = readRegister8(REG_STATUS);
    if (status & STATUS_ML) return MagnetStatus.TooWeak;
    if (status & STATUS_MH) return MagnetStatus.TooStrong;
    if (status & STATUS_MD) return MagnetStatus.Ok;
    return MagnetStatus.TooWeak;
  }

  /**
   * Automatic gain control value (0-255). Rises as the magnet gets weaker
   * or farther away; useful for fine-tuning magnet placement.
   */
  //% blockId=as5600_agcvalue
  //% block="AS5600 AGC value"
  //% weight=70
  //% group="Magnet"
  //% tooltip="Automatic gain control reading (0-255) — higher means a weaker/farther magnet"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  export function agcValue(): number {
    return readRegister8(REG_AGC);
  }

  /**
   * Run code when the sensor rotates clockwise or counterclockwise by more
   * than a couple of degrees.
   * @param direction which rotation direction to respond to
   * @param body code to run when the event fires
   */
  //% blockId=as5600_onrotated
  //% block="AS5600 on rotated %direction"
  //% weight=40
  //% group="Rotation"
  //% tooltip="Run code when the sensor rotates clockwise or counterclockwise"
  //% helpUrl="https://github.com/steveturbek/pxt-AS5600-magnetic-angle-sensor"
  //% direction.defl=as5600.RotationDirection.Clockwise
  export function onRotated(direction: RotationDirection, body: () => void): void {
    startPolling();
    if (direction == RotationDirection.Clockwise) control.onEvent(ROTATED_CLOCKWISE_ID, 0, body);
    else control.onEvent(ROTATED_COUNTERCLOCKWISE_ID, 0, body);
  }
}
