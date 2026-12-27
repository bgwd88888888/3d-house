import { useCallback, useState, type RefObject } from "react";
import type { KartEngine } from "@/lib/kart/engine";
import type { Layouts } from "@/lib/kart/pad";
import { loadLayouts, storeLayouts, loadSettings, storeSetting } from "@/lib/kart/records";
import { defaultSettings, type KartSettings } from "@/lib/kart/settings";

export function useKartSettings(engine: RefObject<KartEngine | null>) {
  const [values, setValues] = useState(defaultSettings);
  const [layouts, setLayouts] = useState<Layouts>({});
  const [editing, edit] = useState(false);
  function saveLayouts(next: Layouts) {
    setLayouts(next);
    storeLayouts(next);
    edit(false);
  }
  const restore = useCallback(() => {
    const saved = loadSettings();
    engine.current?.configure(saved);
    setValues(saved);
    setLayouts(loadLayouts());
  }, [engine]);

  function select(key: keyof KartSettings, index: number) {
    if (values[key] === index) return;
    const next = { ...values, [key]: index };
    engine.current?.configure(next);
    setValues(next);
    storeSetting(key, index);
  }

  return { values, restore, select, editing, edit, layouts, saveLayouts };
}
