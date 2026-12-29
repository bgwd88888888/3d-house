import { useRef, useState, type PointerEvent } from "react";
import type { Action, RaceInput } from "@/lib/kart/input";
import type { KeyBoxes } from "@/lib/kart/pad";
import { arrowPressure, slideKey } from "@/lib/kart/touch";

export function useTouchButtons(press: RaceInput["press"], boxes?: KeyBoxes, progressive = false) {
  const contacts = useRef(new Map<number, Action>());
  const [pressed, setPressed] = useState<ReadonlySet<Action>>(() => new Set());

  function update(id: number, action?: Action, strength?: number) {
    const active = contacts.current;
    if (active.get(id) === action) {
      if (strength !== undefined) press(id, action, strength);
      return;
    }
    if (action) active.set(id, action);
    else active.delete(id);
    press(id, action, strength);
    setPressed(new Set(active.values()));
  }

  function release(event: PointerEvent) {
    update(event.pointerId);
  }

  function bind(action: Action) {
    return {
      "data-pressed": pressed.has(action),
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event.pointerId, action);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const { pointerId: id, currentTarget: key } = event;
        if (!boxes || !key.hasPointerCapture(id)) return;
        const rect = key.parentElement!.getBoundingClientRect();
        const x = event.clientX - rect.x, y = event.clientY - rect.y;
        const target = slideKey(action, contacts.current.get(id), x, y, boxes);
        update(id, target, progressive && (target === "left" || target === "right") ? arrowPressure(x, y, boxes) : undefined);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
    };
  }

  return { bind };
}
