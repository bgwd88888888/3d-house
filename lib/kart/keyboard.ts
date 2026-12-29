export const actionLabels = {
  gas: "加速", brake: "刹车 / 倒车", left: "左转", right: "右转", drift: "漂移", boost: "氮气",
  mini: "小喷", item: "使用道具", rear: "回头看", camera: "切换视角", reset: "赛车复位",
};
export type KeyboardAction = keyof typeof actionLabels;
export const keyboardActions = Object.keys(actionLabels) as KeyboardAction[];
export type KeyBindings = Record<KeyboardAction, readonly [string, string]>;
export type KeySlot = { action: KeyboardAction; index: 0 | 1 };

export const defaultBindings: KeyBindings = {
  gas: ["KeyW", "ArrowUp"],
  brake: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  drift: ["Space", ""],
  boost: ["Shift", "KeyX"],
  mini: ["KeyE", ""],
  item: ["KeyQ", "KeyZ"],
  rear: ["KeyV", ""],
  camera: ["KeyC", ""],
  reset: ["KeyR", ""],
};

const labels: Record<string, string> = {
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
  Space: "空格", Shift: "Shift", Control: "Ctrl",
  Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
  Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Backquote: "`",
  Home: "Home", End: "End", Insert: "Ins", Delete: "Del", PageUp: "PgUp", PageDown: "PgDn",
  NumpadAdd: "Num +", NumpadSubtract: "Num -", NumpadMultiply: "Num *", NumpadDivide: "Num /", NumpadDecimal: "Num .",
};
const shortcuts = new Set(["KeyF", "KeyM", "KeyN", "KeyP"]);

export function keyCode(code: string) {
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  if (code === "ControlLeft" || code === "ControlRight") return "Control";
  if (shortcuts.has(code)) return "";
  return Object.prototype.hasOwnProperty.call(labels, code) || /^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code) ? code : "";
}

export function keyLabel(code: string) {
  return labels[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num ");
}

export function keyHint(bindings: KeyBindings, action: KeyboardAction, all = false) {
  const [primary, backup] = bindings[action];
  return all && backup ? `${keyLabel(primary)} / ${keyLabel(backup)}` : keyLabel(primary);
}

export function findBinding(bindings: KeyBindings, code: string): KeySlot | undefined {
  if (!code) return;
  for (const action of keyboardActions) {
    const index = bindings[action].indexOf(code);
    if (index === 0 || index === 1) return { action, index };
  }
}

function withKey(bindings: KeyBindings, { action, index }: KeySlot, code: string): KeyBindings {
  const [primary, backup] = bindings[action];
  return { ...bindings, [action]: index === 0 ? [code, backup] : [primary, code] };
}

type BindingChange = { next: KeyBindings; conflict?: KeySlot; error?: string };

export function changeBinding(bindings: KeyBindings, slot: KeySlot, code: string): BindingChange {
  const previous = bindings[slot.action][slot.index];
  if (code === previous) return { next: bindings };
  if (!code && slot.index === 0) return { next: bindings, error: "每个操作都需要一个主键。" };
  if (keyCode(code) !== code) return { next: bindings, error: "这个按键不可用，请换一个。" };
  const conflict = findBinding(bindings, code);
  if (!previous && conflict?.index === 0) {
    return { next: bindings, error: `这是「${actionLabels[conflict.action]}」的主键，请先为它更换主键。` };
  }
  const swapped = conflict ? withKey(bindings, conflict, previous) : bindings;
  return { next: withKey(swapped, slot, code), conflict };
}

export function parseBindings(value: unknown): KeyBindings {
  const result = { ...defaultBindings };
  const used = new Set<string>();
  for (const action of keyboardActions) {
    const pair = (value as Partial<KeyBindings> | null)?.[action];
    if (!Array.isArray(pair) || pair.length !== 2 || !pair[0]) return defaultBindings;
    for (const code of pair) {
      if (code === "") continue;
      if (typeof code !== "string" || keyCode(code) !== code || used.has(code)) return defaultBindings;
      used.add(code);
    }
    result[action] = [pair[0], pair[1]];
  }
  return result;
}
