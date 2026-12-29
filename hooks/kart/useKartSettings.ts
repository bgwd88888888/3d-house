import { useCallback, useState, type RefObject } from "react";
import type { KartEngine } from "@/lib/kart/engine";
import { defaultBindings, type KeyBindings } from "@/lib/kart/keyboard";
import type { Layouts } from "@/lib/kart/pad";
import { loadBindings, loadLayouts, storeBindings, storeLayouts, loadSettings, storeSetting } from "@/lib/kart/records";
import { defaultSettings, type KartSettings } from "@/lib/kart/settings";

export function useKartSettings(engine: RefObject<KartEngine | null>) {
  const [values, setValues] = useState(defaultSettings);
  const [layouts, setLayouts] = useState<Layouts>({});
  const [bindings, setBindings] = useState(defaultBindings);
  const [bindingsSaved, setBindingsSaved] = useState(true);
  const [editing, edit] = useState(false);
  const applyBindings = useCallback((next: KeyBindings) => {
    engine.current?.input.setBindings(next);
    setBindings(next);
  }, [engine]);

  function saveBindings(next: KeyBindings) {
    applyBindings(next);
    setBindingsSaved(storeBindings(next));
    edit(false);
  }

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
    applyBindings(loadBindings());
  }, [engine, applyBindings]);

  function select(key: keyof KartSettings, index: number) {
    if (values[key] === index) return;
    const next = { ...values, [key]: index };
    engine.current?.configure(next);
    setValues(next);
    storeSetting(key, index);
  }

  return { values, restore, select, editing, edit, layouts, saveLayouts, bindings, bindingsSaved, saveBindings };
}
