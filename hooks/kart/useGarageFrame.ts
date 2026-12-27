import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { GarageFrame } from "@/lib/kart/render/garageFrame";

function garageFrame(width: number, height: number, gallery: DOMRect, controls: DOMRect, drivers: DOMRect): GarageFrame {
  const portrait = width / height < 1.02;
  // In landscape the driver buttons and the course panel flank the turntable.
  const left = portrait ? 0 : drivers.right;
  const right = portrait ? width : gallery.right;
  return {
    x: (left + right) / (2 * width),
    y: (gallery.bottom + controls.top) / (2 * height),
    width: Math.max(1, right - left) / width,
    height: Math.max(1, controls.top - gallery.bottom) / height,
    drivers: portrait ? { right: drivers.right / width, bottom: drivers.bottom / height } : undefined,
  };
}

export function useGarageFrame(active: boolean, onChange: (frame?: GarageFrame) => void) {
  const gallery = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLElement>(null);
  const drivers = useRef<HTMLDivElement>(null);
  const update = useEffectEvent(onChange);
  useLayoutEffect(() => {
    const button = gallery.current;
    const car = controls.current;
    const picker = drivers.current;
    const area = button?.parentElement;
    if (!active || !button || !car || !picker || !area) return;
    const mobile = matchMedia("(pointer: coarse), (max-width: 960px)");
    const measure = () => {
      update(mobile.matches && area.clientWidth && area.clientHeight
        ? garageFrame(area.clientWidth, area.clientHeight, button.getBoundingClientRect(), car.getBoundingClientRect(), picker.getBoundingClientRect())
        : undefined);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [area, button, car, picker]) observer.observe(element);
    mobile.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", measure);
      update();
    };
  }, [active]);
  return { gallery, controls, drivers };
}
