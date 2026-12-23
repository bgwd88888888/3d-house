import { useRef, type MouseEvent, type PointerEvent } from "react";

export function useCardGesture(turn: (step: -1 | 1) => void, tap: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || !start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      turn(dx < 0 ? 1 : -1);
    } else if (Math.hypot(dx, dy) < 12) {
      tap();
    }
  }

  function onClick(event: MouseEvent<HTMLButtonElement>) {
    // Keyboard and assistive clicks have no preceding pointer gesture.
    if (event.detail === 0) tap();
  }

  return { onPointerDown, onPointerUp, onPointerCancel: () => { start.current = null; }, onClick };
}
