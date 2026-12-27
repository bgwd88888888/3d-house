import { useRef, useState, type PointerEvent } from "react";
import type { Action, RaceInput } from "@/lib/kart/input";
import type { KeyBoxes } from "@/lib/kart/pad";
import { slideKey } from "@/lib/kart/touch";

export function useTouchButtons(press: RaceInput["press"], boxes?: KeyBoxes) {
  const contacts = useRef(new Map<number, Action>());
  const [pressed, setPressed] = useState<ReadonlySet<Action>>(() => new Set());

  function update(id: number, action?: Action) {
    const active = contacts.current;
    if (active.get(id) === action) return;
    if (action) active.set(id, action);
    else active.delete(id);
    press(id, action);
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
        update(id, slideKey(action, contacts.current.get(id), event.clientX - rect.x, event.clientY - rect.y, boxes));
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
    };
  }

  return { bind };
}
