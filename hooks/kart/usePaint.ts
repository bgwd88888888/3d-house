import { useCallback, useState } from "react";
import { isSchemeIndex } from "@/lib/kart/paint";
import { loadPaint, storePaint } from "@/lib/kart/records";

export function usePaint() {
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState<number>();
  const [saved, setSaved] = useState(true);

  const restore = useCallback(() => {
    const index = loadPaint();
    setActive(index);
    return index;
  }, []);

  function equip() {
    if (!isSchemeIndex(preview)) return;
    setActive(preview);
    setSaved(storePaint(preview));
    setPreview(undefined);
  }

  return { active, preview, setPreview, saved, restore, equip };
}
