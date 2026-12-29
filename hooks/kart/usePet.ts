import { useCallback, useState, type RefObject } from "react";
import type { KartEngine } from "@/lib/kart/engine";
import { NO_PET, PETS } from "@/lib/kart/pets";
import { loadPet, storePet } from "@/lib/kart/records";
import { wrap } from "@/lib/kart/track";

export function usePet(engine: RefObject<KartEngine | null>) {
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState<number>();

  const restore = useCallback(() => {
    const value = loadPet();
    engine.current?.stage.selectPet(value);
    setActive(value);
  }, [engine]);

  function inspect(id = active === NO_PET ? 0 : active) {
    if (!PETS[id]) return;
    setPreview(id);
    engine.current?.stage.selectPet(id, true);
  }

  function close() {
    if (preview === undefined) return;
    setPreview(undefined);
    engine.current?.stage.selectPet(active);
  }

  function equip(id = preview) {
    if (id === undefined || (id !== NO_PET && !PETS[id])) return;
    storePet(id);
    setActive(id);
    setPreview(undefined);
    engine.current?.stage.selectPet(id);
  }

  return { active, preview, restore, close, inspect, equip, step: (n: number) => inspect(wrap((preview ?? active) + n, PETS.length)) };
}
