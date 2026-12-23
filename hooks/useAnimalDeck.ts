import { useCallback, useEffect, useState } from "react";
import { habitats, type Habitat } from "@/lib/animalCards";

export function useAnimalDeck() {
  const [habitat, setHabitat] = useState(habitats[0]);
  const [index, setIndex] = useState(0);
  const count = habitat.animals.length;

  function selectHabitat(next: Habitat) {
    if (next === habitat) return;
    setHabitat(next);
    setIndex(0);
  }

  const turn = useCallback((step: -1 | 1) => {
    setIndex((current) => (current + step + count) % count);
  }, [count]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      if (event.key === "ArrowLeft") turn(-1);
      if (event.key === "ArrowRight") turn(1);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [turn]);

  return { habitat, selectHabitat, index, selectAnimal: setIndex, turn };
}
