import { useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { keyBoxes, mirrorLayout, overlap, type KeyConfig, type Layouts, type PadKey, type PadLayout, type PadSize } from "@/lib/kart/pad";

export function useTouchLayout(layouts: Layouts, size: number, editing = false) {
  const pad = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<PadSize>({ width: 828, height: 292, orientation: "landscape" });
  useLayoutEffect(() => {
    const node = pad.current!;
    const resize = () => setArea({ width: node.clientWidth, height: node.clientHeight,
      orientation: window.innerHeight > window.innerWidth ? "portrait" : "landscape" });
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    return () => observer.disconnect();
  }, []);
  const layout = layouts[area.orientation] ?? {};
  const boxes = keyBoxes(area, size, layout);
  const blocked = overlap(boxes);
  return { pad, area, layout, blocked,
    boxes: blocked && !editing ? keyBoxes(area, size, { leftHand: layout.leftHand }) : boxes };
}

export function useTouchBounds(pad: RefObject<HTMLDivElement | null>, area: PadSize, active: boolean, onChange: (keys: DOMRect[]) => void) {
  const update = useEffectEvent(onChange);
  useLayoutEffect(() => {
    if (!active || !pad.current) return;
    update(Array.from(pad.current.children, key => key.getBoundingClientRect()));
    return () => update([]);
  }, [active, pad, area]);
}

export function useLayoutEditor(initial: Layouts, size: number) {
  const [draft, setDraft] = useState(initial);
  const [active, select] = useState<PadKey>("drift");
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const state = useTouchLayout(draft, size, true);
  const { layout, area, boxes } = state;
  const selected = layout.keys?.[active] ?? {};
  function patch(value: PadLayout) {
    setDraft({ ...draft, [area.orientation]: value });
  }
  function change(config: KeyConfig) {
    patch({ ...layout, keys: { ...layout.keys, [active]: { ...selected, ...config } } });
  }
  function bind(key: PadKey) {
    return {
      "aria-pressed": key === active,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (drag.current) return;
        select(key);
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: boxes[key].x - event.clientX, y: boxes[key].y - event.clientY };
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = drag.current;
        if (start?.id !== event.pointerId || key !== active) return;
        change({ x: Math.min(1, Math.max(0, (event.clientX + start.x) / area.width)),
          y: Math.min(1, Math.max(0, (event.clientY + start.y) / area.height)) });
      },
      onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerId === drag.current?.id) drag.current = null;
      },
    };
  }
  return { ...state, draft, active, selected, bind, change, reset: () => patch({}), mirror: () => patch(mirrorLayout(layout)) };
}
