import { useCallback, useState } from "react";
import { available, type PaintCollection } from "@/lib/kart/paint";
import { loadPaint, storePaint } from "@/lib/kart/records";

export function usePaint() {
  const [collection, setCollection] = useState<PaintCollection>({ active: 0, earned: [] });
  const [preview, setPreview] = useState<number>();
  const [reward, setReward] = useState<number>();
  const [saved, setSaved] = useState(true);

  const restore = useCallback(() => {
    const data = loadPaint();
    setCollection(data);
    return data.active;
  }, []);

  function save(data: PaintCollection) {
    setCollection(data);
    setSaved(storePaint(data));
  }

  function unlock(index: number) {
    if (index < 0 || available(index, collection)) return;
    save({ ...collection, earned: [...collection.earned, index] });
    setReward(index);
  }

  function equip() {
    if (preview === undefined || !available(preview, collection)) return;
    save({ ...collection, active: preview });
    setPreview(undefined);
  }

  return { collection, preview, setPreview, reward, saved, restore, unlock, equip, clearReward: () => setReward(undefined) };
}
