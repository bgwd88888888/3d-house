import type { Action } from "./input";
import type { KeyBoxes } from "./pad";

type PadBounds = Pick<DOMRect, "left" | "top" | "width" | "height">;

// Leave a neutral strip between the keys and tolerate thumb movement off the rim.
export function touchDirection(x: number, y: number, pad: PadBounds) {
  const offset = (x - pad.left) / pad.width - 0.5;
  const vertical = (y - pad.top) / pad.height;
  if (vertical < -0.3 || vertical > 1.3 || Math.abs(offset) > 0.62 || Math.abs(offset) < 0.045) return;
  return offset < 0 ? "left" : "right";
}

const comboKeys = ["drift", "boost", "mini"] as const;

export function slideKey(start: Action, active: Action | undefined, x: number, y: number, boxes: KeyBoxes) {
  const { left, right } = boxes;
  if (start === "left" || start === "right") {
    // Project the touch onto the axis of the two arrows, even after an edit.
    const dx = right.x - left.x, dy = right.y - left.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const along = ((x - left.x) * dx + (y - left.y) * dy) / length;
    const across = ((y - left.y) * dx - (x - left.x) * dy) / length;
    const width = length + (left.width + right.width) / 2;
    const height = (left.height + right.height) / 2;
    return touchDirection(along, across, { left: (length - width) / 2, top: -height / 2, width, height });
  }
  if (start === "drift" || start === "boost" || start === "mini") {
    for (const key of comboKeys) {
      const b = boxes[key];
      if (Math.hypot((b.x - x) / b.width, (b.y - y) / b.height) < 0.52) return key;
    }
  }
  return active;
}
