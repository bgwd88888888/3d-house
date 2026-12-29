import { type Controls } from "./grid";
import { defaultBindings, findBinding, keyCode, type KeyBindings, type KeyboardAction } from "./keyboard";

export type Action = Exclude<KeyboardAction, "camera" | "reset">;
const tapActions: Action[] = ["item", "boost", "drift", "mini"];

export function readPad(pad?: { axes: readonly number[]; buttons: readonly Pick<GamepadButton, "pressed">[] }) {
  const press = (index: number) => !!pad?.buttons[index]?.pressed;
  const stick = pad?.axes[0] || 0;
  const steer = Math.sign(stick) * Math.max(0, (Math.abs(stick) - 0.14) / 0.86);
  return {
    gas: press(7) || press(0), brake: press(6), steer: Number(press(15)) - Number(press(14)) || steer,
    drift: press(1), mini: press(5), boost: press(2), item: press(3), rear: press(4),
  };
}

export class RaceInput {
  private bindings = defaultBindings;
  private keys = new Map<string, Action>();
  private touch = new Map<number, { action: Action; strength: number }>();
  private taps = new Set<Action>();
  private heldDrift = false;
  auto = false;
  sensitivity = 1;
  assist = 1;
  rear = false;

  setBindings(bindings: KeyBindings) {
    this.clear();
    this.bindings = bindings;
  }

  private queueTap(action: Action) {
    if (tapActions.includes(action) && !this.down(action)) this.taps.add(action);
  }

  key(code: string, pressed: boolean) {
    if (!pressed) {
      this.keys.delete(code);
      return;
    }
    const action = findBinding(this.bindings, keyCode(code))?.action;
    if (!action || action === "camera" || action === "reset") return action;
    this.queueTap(action);
    // Keep the physical keys separate so releasing one Shift doesn't release the other.
    this.keys.set(code, action);
    return action;
  }

  press(id: number, action?: Action, strength = 1) {
    if (action) {
      this.queueTap(action);
      this.touch.set(id, { action, strength });
    } else this.touch.delete(id);
  }

  clear() {
    this.keys.clear();
    this.touch.clear();
    this.taps.clear();
    this.heldDrift = false;
    this.rear = false;
  }

  private keyboardDown(action: Action) {
    for (const held of this.keys.values()) if (held === action) return true;
    return false;
  }

  private down(action: Action) {
    if (this.taps.has(action) || this.keyboardDown(action)) return true;
    for (const pressed of this.touch.values()) if (action === pressed.action) return true;
    return false;
  }

  private steering(direction: "left" | "right") {
    if (this.keyboardDown(direction)) return 1;
    let held = 0;
    for (const press of this.touch.values()) {
      if (press.action === direction) held = Math.max(held, press.strength);
    }
    return held;
  }

  // A release and a fresh tap can arrive between two render frames.
  // Sample the release first so the second tap can chain the exit boost.
  private driftReleased() {
    return this.heldDrift && this.taps.has("drift");
  }

  read(gamepad?: Gamepad): Controls {
    const pad = readPad(gamepad);
    const brake = this.down("brake") || pad.brake;
    this.rear = this.down("rear") || pad.rear;
    const input = {
      gas: !brake && (this.auto || this.down("gas") || pad.gas),
      steer: this.steering("right") - this.steering("left") || pad.steer,
      sensitivity: this.sensitivity, assist: this.assist,
      mini: this.down("mini") || pad.mini,
      brake, drift: (this.down("drift") && !this.driftReleased()) || pad.drift,
      boost: this.down("boost") || pad.boost, item: this.down("item") || pad.item,
    };
    return input;
  }

  consumeTaps() {
    const pending = this.driftReleased();
    this.taps.clear();
    this.heldDrift = !pending && this.down("drift");
    if (pending) this.taps.add("drift");
  }
}
