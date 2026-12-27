import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";

export function useKartStrip(selected: number) {
  const strip = useRef<HTMLDivElement>(null);
  const [before, setBefore] = useState(false);
  const [after, setAfter] = useState(false);

  const reveal = useEffectEvent((behavior: ScrollBehavior) => {
    const row = strip.current!;
    if (row.scrollWidth > row.clientWidth) {
      row.children[selected]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior });
    }
  });

  useLayoutEffect(() => {
    const row = strip.current!;
    const updateEdges = () => {
      setBefore(row.scrollLeft > 1);
      setAfter(row.scrollWidth - row.clientWidth - row.scrollLeft > 1);
    };
    const resize = () => {
      reveal("instant");
      updateEdges();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(row);
    row.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", updateEdges);
    };
  }, []);

  useLayoutEffect(() => {
    const request = requestAnimationFrame(() => reveal("auto"));
    return () => cancelAnimationFrame(request);
  }, [selected]);

  return { strip, before, after };
}
