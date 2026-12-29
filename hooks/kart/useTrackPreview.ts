import { useEffect, useRef, useState, type RefObject } from "react";
import type { KartEngine } from "@/lib/kart/engine";
import { trackAt } from "@/lib/kart/tracks";

// Give the selected card a paint before building its 3D scenery. Any newer
// selection or a race start supersedes the queued showroom render.
export function useTrackPreview(engine: RefObject<KartEngine | null>) {
  const frame = useRef<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => () => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
  }, []);

  function cancel() {
    if (frame.current === undefined) return;
    cancelAnimationFrame(frame.current);
    frame.current = undefined;
    setLoading(false);
  }

  function show(index: number, kart: number, scheme: number, racer: number, defer = false) {
    cancel();
    const draw = () => engine.current?.showroom(trackAt(index), kart, scheme, racer);
    if (!defer) return draw();
    setLoading(true);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => {
        frame.current = undefined;
        draw();
        setLoading(false);
      });
    });
  }

  return { show, cancel, loading };
}
