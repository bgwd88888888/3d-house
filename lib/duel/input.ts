import type { Pair, Side } from "./roster";

export const controls = [
  { left: "KeyA", right: "KeyD", jump: "KeyW", guard: "KeyS", strike: "KeyF", skill: "KeyG", ultimate: "KeyH" },
  { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", guard: "ArrowDown", strike: "KeyJ", skill: "KeyK", ultimate: "KeyL" },
] as const;
export type Action = keyof typeof controls[0];
export const legends = {left: "向左", right: "向右", jump: "跳跃", guard: "格挡", strike: "攻击", skill: "绝技", ultimate: "奥义"};
export const actions = Object.keys(legends) as Action[];
const arrows: Record<string, string> = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" };
export const keyName = (code: string) => arrows[code] ?? code.replace("Key", "");

export interface Intent {
  move: number;
  dash: number;
  jump: boolean;
  guard: boolean;
  strike: boolean;
  skill: boolean;
  ultimate: boolean;
}
export const neutral = (): Intent => ({
  move: 0, dash: 0, jump: false, guard: false, strike: false, skill: false, ultimate: false,
});

const bindings = new Map<string, [Side, Action]>();
for (const side of [0, 1] as const) {
  for (const action of actions) bindings.set(controls[side][action], [side, action]);
}
export const binding = (code: string) => bindings.get(code);

type Press = { side: Side; action: Action };

// Keep quick taps between physics ticks, including concurrent fingers on the same key.
export class DuelInput {
  private held = new Map<string, Press>();
  private taps: Pair<Set<Action>> = [new Set(), new Set()];
  private last: Pair<{ direction: number; tick: number }> = [{direction: 0, tick: 0}, {direction: 0, tick: 0}];

  press(source: string, side: Side, action: Action) {
    if (this.held.get(source)?.action === action && this.held.get(source)?.side === side) return;
    this.held.set(source, { side, action });
    this.taps[side].add(action);
  }

  release(source: string) {
    this.held.delete(source);
  }

  clear() {
    this.held.clear();
    for (const keys of this.taps) keys.clear();
    for (const tap of this.last) tap.direction = 0;
  }

  sample(side: Side, tick: number): Intent {
    const keys = this.taps[side];
    const dir = Number(keys.has("right")) - Number(keys.has("left"));
    const last = this.last[side];
    const dash = dir === last.direction && tick - last.tick <= 14 ? dir : 0;
    if (dir) this.last[side] = {direction: dash ? 0 : dir, tick};
    const jump = keys.has("jump"), skill = keys.has("skill"), ultimate = keys.has("ultimate");
    for (const held of this.held.values()) if (held.side === side) keys.add(held.action);
    const move = Number(keys.has("right")) - Number(keys.has("left"));
    const intent = {move, dash, jump, guard: keys.has("guard"), strike: keys.has("strike"), skill, ultimate};
    keys.clear();
    return intent;
  }
}
