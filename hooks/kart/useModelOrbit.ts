import { useRef, type PointerEvent, type WheelEvent } from "react";

type Position = { x: number; y: number };
const distance = (a: Position,b: Position) => Math.hypot(a.x-b.x,a.y-b.y);

export function useModelOrbit(move: (dx: number, dy: number, scale: number) => void) {
  const touches = useRef(new Map<number, Position>());

  function onPointerDown(e: PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    touches.current.set(e.pointerId,{ x:e.clientX, y:e.clientY });
  }

  function onPointerMove(e: PointerEvent) {
    const active = touches.current;
    const last = active.get(e.pointerId);
    if (!last) return;
    const next = { x:e.clientX, y:e.clientY };
    if (active.size === 1) move(next.x-last.x,next.y-last.y,1);
    else if (active.size === 2) {
      const other = [...active.values()].find(p=>p!==last)!;
      const start = distance(last,other);
      if (start > 4) move(0,0,distance(next,other)/start);
    }
    active.set(e.pointerId,next);
  }

  function onLostPointerCapture(e: PointerEvent) {
    touches.current.delete(e.pointerId);
  }

  function onWheel(e: WheelEvent) {
    move(0,0,Math.exp(-e.deltaY*0.0014));
  }

  return {onPointerDown,onPointerMove,onLostPointerCapture,onWheel};
}
