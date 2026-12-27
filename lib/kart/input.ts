import { type Controls } from "./grid";

const bindings = {
  gas: ["ArrowUp", "KeyW"],
  brake: ["ArrowDown", "KeyS"],
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  drift: ["ShiftLeft", "ShiftRight", "Space"],
  mini: ["KeyE"],
  boost: ["KeyX", "ControlLeft", "ControlRight"],
  item: ["KeyQ", "KeyZ"],
  rear: ["KeyV"],
};

export type Action = keyof typeof bindings;
export const driveKeys = new Set(Object.values(bindings).flat());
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
  private keys = new Set<string>();
  private touch = new Map<number, Action>();
  private taps = new Set<Action>();
  private heldDrift = false;
  auto = false;
  sensitivity = 1;
  assist = 1;
  rear = false;

  key(code: string, pressed: boolean) {
    if (pressed) {
      if (!this.keys.has(code)) {
        const action = tapActions.find(name => bindings[name].includes(code));
        if (action && !this.down(action)) this.taps.add(action);
      }
      this.keys.add(code);
    } else this.keys.delete(code);
  }

  press(id: number, action?: Action) {
    if (action) {
      if (tapActions.includes(action) && !this.down(action)) this.taps.add(action);
      this.touch.set(id, action);
    } else this.touch.delete(id);
  }

  clear() {
    this.keys.clear();
    this.touch.clear();
    this.taps.clear();
    this.heldDrift = false;
    this.rear = false;
  }

  private down(action: Action) {
    if (this.taps.has(action) || bindings[action].some(code => this.keys.has(code))) return true;
    for (const pressed of this.touch.values()) if (action === pressed) return true;
    return false;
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
      steer: Number(this.down("right")) - Number(this.down("left")) || pad.steer,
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
