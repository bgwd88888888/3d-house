import { useRef, type PointerEvent } from "react";
import type { RaceInput } from "@/lib/kart/input";
import { stickAxis } from "@/lib/kart/touch";

export function useSteeringStick(press: RaceInput["press"]) {
  const knob = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; mid: number; range: number } | null>(null);

  function move({ clientX, pointerId }: PointerEvent) {
    const hit = drag.current;
    if (hit?.id !== pointerId) return;
    const axis = stickAxis((clientX - hit.mid) / hit.range);
    press(pointerId, axis < 0 ? "left" : axis > 0 ? "right" : undefined, Math.abs(axis));
    if (knob.current) knob.current.style.transform = `translateX(${axis * hit.range}px)`;
  }

  function release({ pointerId }: PointerEvent) {
    if (drag.current?.id !== pointerId) return;
    drag.current = null;
    if (knob.current) knob.current.style.transform = "";
    press(pointerId);
  }

  return { knob, bind: {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (drag.current) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      drag.current = { id: event.pointerId, mid: bounds.left + bounds.width / 2, range: Math.max(1, (bounds.width - bounds.height) / 2) };
      event.currentTarget.setPointerCapture(event.pointerId);
      move(event);
    },
    onPointerMove: move,
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  } };
}
