import { useEffect, useEffectEvent, useState } from "react";
import { changeBinding, defaultBindings, keyCode, type KeyBindings, type KeySlot } from "@/lib/kart/keyboard";

type Capture = {
  slot: KeySlot;
  error?: string;
  conflict?: { other: KeySlot; next: KeyBindings };
};

export function useKeyboardEditor(initial: KeyBindings, close: () => void) {
  const [draft, setDraft] = useState(initial);
  const [capture, setCapture] = useState<Capture>();

  function apply(next: KeyBindings) {
    setDraft(next);
    setCapture(undefined);
  }

  function change(slot: KeySlot, code: string) {
    const { next, conflict, error } = changeBinding(draft, slot, code);
    if (error) setCapture({ slot, error });
    else if (conflict) setCapture({ slot, conflict: { other: conflict, next } });
    else apply(next);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.code === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        if (capture) setCapture(undefined);
        else close();
      }
      return;
    }
    if (!capture || capture.conflict || event.isComposing || event.metaKey || event.altKey) return;
    if (event.code === "Tab") {
      setCapture(undefined);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    const code = keyCode(event.code);
    if (code) change(capture.slot, code);
    else setCapture({ slot: capture.slot, error: "该键已保留或不可用，请换一个键。" });
  });

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", keydown, true);
    return () => window.removeEventListener("keydown", keydown, true);
  }, []);

  return {
    draft, capture, select: (slot?: KeySlot) => setCapture(slot && { slot }),
    clear: (slot: KeySlot) => change(slot, ""),
    reset: () => apply(defaultBindings),
    confirm: () => { if (capture?.conflict) apply(capture.conflict.next); },
  };
}
